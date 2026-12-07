import { useEffect, useRef, useState } from "react";
import {
    BriefcaseIcon,
    CheckCircle2Icon,
    CrosshairIcon,
    HomeIcon,
    Loader2Icon,
    MapPinIcon,
    PencilIcon,
    PlusIcon,
    Trash2Icon,
    XIcon,
} from "lucide-react";
import { MapContainer, Marker, TileLayer, useMap, useMapEvents } from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import toast from "react-hot-toast";
import { useAppContext, type AddressInput } from "../../context/AppContext";
import { iconsForLeafpad } from "../../assets/assets";
import type { Address } from "../../types";

const pinIcon = L.icon({
    iconUrl: iconsForLeafpad.destination,
    iconSize: [32, 32],
    iconAnchor: [16, 32],
});

const DEFAULT_COORDS = { lat: 27.7172, lng: 85.324 }; // Kathmandu default

const EMPTY_FORM: AddressInput = {
    label: "Home",
    address: "",
    city: "",
    state: "",
    zip: "",
    isDefault: false,
    lat: DEFAULT_COORDS.lat,
    lng: DEFAULT_COORDS.lng,
};

interface NominatimAddress {
    house_number?: string;
    road?: string;
    pedestrian?: string;
    footway?: string;
    path?: string;
    neighbourhood?: string;
    suburb?: string;
    quarter?: string;
    residential?: string;
    hamlet?: string;
    village?: string;
    city_district?: string;
    city?: string;
    town?: string;
    municipality?: string;
    county?: string;
    state_district?: string;
    state?: string;
    province?: string;
    region?: string;
    postcode?: string;
}

interface NominatimReverseResponse {
    name?: string;
    display_name?: string;
    address?: NominatimAddress;
    error?: string;
}

function parseReverseGeocode(data: NominatimReverseResponse) {
    const addr = data.address ?? {};

    const city =
        addr.city ||
        addr.town ||
        addr.municipality ||
        addr.village ||
        addr.county ||
        addr.state_district ||
        "";

    const state = addr.state || addr.province || addr.region || "";
    const zip = addr.postcode || "";

    const roadPart = [
        addr.house_number,
        addr.road || addr.pedestrian || addr.footway || addr.path,
    ]
        .filter(Boolean)
        .join(" ")
        .trim();

    const areaPart =
        addr.neighbourhood ||
        addr.suburb ||
        addr.quarter ||
        addr.residential ||
        addr.hamlet ||
        addr.city_district ||
        "";

    const streetParts: string[] = [];
    const pushUnique = (val?: string) => {
        const trimmed = val?.trim();
        if (!trimmed) return;
        const lower = trimmed.toLowerCase();
        if (lower === city.toLowerCase() || lower === state.toLowerCase()) return;
        if (streetParts.some((p) => p.toLowerCase() === lower)) return;
        streetParts.push(trimmed);
    };

    if (data.name && !roadPart) {
        pushUnique(data.name);
    }
    pushUnique(roadPart);
    pushUnique(areaPart);

    let street = streetParts.join(", ");
    if (!street && data.display_name) {
        street = data.display_name
            .split(",")
            .map((part) => part.trim())
            .filter(Boolean)
            .slice(0, 2)
            .join(", ");
    }

    return {
        address: street,
        city,
        state,
        zip,
    };
}

function LocationClickHandler({
    onPick,
}: {
    onPick: (lat: number, lng: number) => void;
}) {
    useMapEvents({
        click(e) {
            onPick(Number(e.latlng.lat.toFixed(5)), Number(e.latlng.lng.toFixed(5)));
        },
    });
    return null;
}

function RecenterMap({ lat, lng }: { lat: number; lng: number }) {
    const map = useMap();
    useEffect(() => {
        map.setView([lat, lng], map.getZoom());
    }, [lat, lng, map]);
    return null;
}

const AddressManager = () => {
    const {
        addresses,
        addAddress,
        updateAddress,
        deleteAddress,
        setDefaultAddress,
    } = useAppContext();

    const [showForm, setShowForm] = useState(false);
    const [editingId, setEditingId] = useState<string | null>(null);
    const [form, setForm] = useState<AddressInput>(EMPTY_FORM);
    const [locating, setLocating] = useState(false);
    const [resolvingAddress, setResolvingAddress] = useState(false);
    const [saving, setSaving] = useState(false);
    const [busyId, setBusyId] = useState<string | null>(null);
    const geocodeAbortRef = useRef<AbortController | null>(null);

    useEffect(() => {
        return () => {
            geocodeAbortRef.current?.abort();
        };
    }, []);

    const openAddForm = () => {
        geocodeAbortRef.current?.abort();
        setResolvingAddress(false);
        setEditingId(null);
        setForm({ ...EMPTY_FORM, isDefault: addresses.length === 0 });
        setShowForm(true);
    };

    const openEditForm = (addr: Address) => {
        geocodeAbortRef.current?.abort();
        setResolvingAddress(false);
        setEditingId(addr._id);
        setForm({
            label: addr.label,
            address: addr.address,
            city: addr.city,
            state: addr.state,
            zip: addr.zip,
            isDefault: addr.isDefault,
            lat: addr.lat,
            lng: addr.lng,
        });
        setShowForm(true);
    };

    const closeForm = () => {
        geocodeAbortRef.current?.abort();
        setResolvingAddress(false);
        setShowForm(false);
        setEditingId(null);
    };

    const handleMapPick = async (lat: number, lng: number) => {
        const roundedLat = Number(lat.toFixed(5));
        const roundedLng = Number(lng.toFixed(5));

        setForm((prev) => ({
            ...prev,
            lat: roundedLat,
            lng: roundedLng,
        }));

        geocodeAbortRef.current?.abort();
        const controller = new AbortController();
        geocodeAbortRef.current = controller;
        setResolvingAddress(true);

        try {
            const response = await fetch(
                `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${roundedLat}&lon=${roundedLng}&addressdetails=1`,
                {
                    headers: {
                        Accept: "application/json",
                        "Accept-Language": "en",
                    },
                    signal: controller.signal,
                }
            );

            if (!response.ok) {
                throw new Error(`Reverse geocoding failed with status ${response.status}`);
            }

            const data: NominatimReverseResponse = await response.json();
            if (data.error) {
                throw new Error(data.error);
            }

            const resolved = parseReverseGeocode(data);
            if (resolved.address || resolved.city || resolved.state || resolved.zip) {
                setForm((prev) => {
                    const cityChanged =
                        Boolean(resolved.city) &&
                        resolved.city.toLowerCase() !== prev.city.trim().toLowerCase();
                    return {
                        ...prev,
                        address: resolved.address || prev.address,
                        city: resolved.city || prev.city,
                        state: resolved.state || prev.state,
                        zip: resolved.zip || (cityChanged ? "" : prev.zip),
                    };
                });
                toast.success("Address filled from map location", { id: "map-geocode" });
            }
        } catch (error) {
            if (error instanceof DOMException && error.name === "AbortError") {
                return;
            }
            toast.error("Could not auto-fill address for this pin. Please enter manually.", {
                id: "map-geocode",
            });
        } finally {
            if (geocodeAbortRef.current === controller) {
                setResolvingAddress(false);
            }
        }
    };

    const handleLocateMe = () => {
        if (!navigator.geolocation) {
            toast.error("Geolocation is not supported by your browser");
            return;
        }
        setLocating(true);
        navigator.geolocation.getCurrentPosition(
            (pos) => {
                setLocating(false);
                void handleMapPick(pos.coords.latitude, pos.coords.longitude);
            },
            () => {
                toast.error("Unable to access location. You can pin directly on the map.");
                setLocating(false);
            }
        );
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!form.address.trim() || !form.city.trim() || !form.state.trim() || !form.zip.trim()) {
            toast.error("Please fill in all address fields");
            return;
        }
        setSaving(true);
        try {
            const ok = editingId
                ? await updateAddress(editingId, form)
                : await addAddress(form);
            if (ok) {
                closeForm();
            }
        } finally {
            setSaving(false);
        }
    };

    const handleDelete = async (id: string) => {
        setBusyId(id);
        try {
            await deleteAddress(id);
            if (editingId === id) {
                closeForm();
            }
        } finally {
            setBusyId(null);
        }
    };

    const handleSetDefault = async (id: string) => {
        setBusyId(id);
        try {
            await setDefaultAddress(id);
        } finally {
            setBusyId(null);
        }
    };

    const getLabelIcon = (label: string) => {
        if (label.toLowerCase() === "home") return HomeIcon;
        if (label.toLowerCase() === "work") return BriefcaseIcon;
        return MapPinIcon;
    };

    return (
        <div className="space-y-5">
            {/* Top Bar */}
            <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="text-xs text-app-text-light">
                    {addresses.length === 0
                        ? "Add a delivery address for faster checkout."
                        : `You have ${addresses.length} saved ${addresses.length === 1 ? "address" : "addresses"}.`}
                </p>

                {!showForm && (
                    <button
                        type="button"
                        onClick={openAddForm}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-app-green hover:bg-app-green-light text-white text-xs font-semibold transition-colors"
                    >
                        <PlusIcon className="size-3.5" />
                        Add New Address
                    </button>
                )}
            </div>

            {/* Add / Edit Address Form */}
            {showForm && (
                <div className="bg-app-cream/50 rounded-xl border border-app-border p-5 animate-fade-in">
                    <div className="flex items-center justify-between pb-3 border-b border-app-border mb-4">
                        <h3 className="text-sm font-bold text-app-green">
                            {editingId ? "Edit Address" : "Add New Address"}
                        </h3>
                        <button
                            type="button"
                            onClick={closeForm}
                            aria-label="Close form"
                            className="p-1 text-app-text-light hover:text-app-text"
                        >
                            <XIcon className="size-4" />
                        </button>
                    </div>

                    <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                        {/* Left Inputs */}
                        <div className="space-y-3.5">
                            {/* Label Selector */}
                            <div>
                                <label className="block text-xs font-semibold text-app-text mb-1.5">
                                    Address Label
                                </label>
                                <div className="flex items-center gap-2">
                                    {["Home", "Work", "Other"].map((lbl) => (
                                        <button
                                            key={lbl}
                                            type="button"
                                            onClick={() => setForm((p) => ({ ...p, label: lbl }))}
                                            className={`px-3.5 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
                                                form.label === lbl
                                                    ? "bg-app-green text-white border-app-green"
                                                    : "bg-white text-app-text border-app-border hover:border-app-green"
                                            }`}
                                        >
                                            {lbl}
                                        </button>
                                    ))}
                                </div>
                            </div>

                            <div>
                                <label className="block text-xs font-semibold text-app-text mb-1.5">
                                    Street Address
                                </label>
                                <input
                                    type="text"
                                    value={form.address}
                                    onChange={(e) =>
                                        setForm((p) => ({ ...p, address: e.target.value }))
                                    }
                                    placeholder="e.g. Baneshwor Chowk, Street 4"
                                    className="w-full px-3.5 py-2.5 rounded-lg bg-white border border-app-border text-sm focus:border-app-green"
                                />
                            </div>

                            <div className="grid grid-cols-2 gap-3">
                                <div>
                                    <label className="block text-xs font-semibold text-app-text mb-1.5">
                                        City
                                    </label>
                                    <input
                                        type="text"
                                        value={form.city}
                                        onChange={(e) =>
                                            setForm((p) => ({ ...p, city: e.target.value }))
                                        }
                                        placeholder="Kathmandu"
                                        className="w-full px-3.5 py-2.5 rounded-lg bg-white border border-app-border text-sm focus:border-app-green"
                                    />
                                </div>
                                <div>
                                    <label className="block text-xs font-semibold text-app-text mb-1.5">
                                        State / Province
                                    </label>
                                    <input
                                        type="text"
                                        value={form.state}
                                        onChange={(e) =>
                                            setForm((p) => ({ ...p, state: e.target.value }))
                                        }
                                        placeholder="Bagmati"
                                        className="w-full px-3.5 py-2.5 rounded-lg bg-white border border-app-border text-sm focus:border-app-green"
                                    />
                                </div>
                            </div>

                            <div>
                                <label className="block text-xs font-semibold text-app-text mb-1.5">
                                    ZIP / Postal Code
                                </label>
                                <input
                                    type="text"
                                    value={form.zip}
                                    onChange={(e) =>
                                        setForm((p) => ({ ...p, zip: e.target.value }))
                                    }
                                    placeholder="44600"
                                    className="w-full px-3.5 py-2.5 rounded-lg bg-white border border-app-border text-sm focus:border-app-green"
                                />
                            </div>

                            <label className="flex items-center gap-2 text-xs font-medium text-app-text cursor-pointer pt-1">
                                <input
                                    type="checkbox"
                                    checked={form.isDefault}
                                    onChange={(e) =>
                                        setForm((p) => ({ ...p, isDefault: e.target.checked }))
                                    }
                                    className="accent-app-green size-4 rounded"
                                />
                                Set as default delivery address
                            </label>

                            <div className="flex items-center gap-2.5 pt-2">
                                <button
                                    type="submit"
                                    disabled={saving}
                                    className="px-5 py-2 rounded-lg bg-app-green hover:bg-app-green-light text-white text-xs font-semibold transition-colors disabled:opacity-60"
                                >
                                    {saving ? "Saving..." : editingId ? "Save Changes" : "Save Address"}
                                </button>
                                <button
                                    type="button"
                                    onClick={closeForm}
                                    className="px-4 py-2 rounded-lg bg-white border border-app-border hover:bg-app-cream text-xs font-medium text-app-text transition-colors"
                                >
                                    Cancel
                                </button>
                            </div>
                        </div>

                        {/* Right Interactive Map Pin Picker */}
                        <div className="space-y-2">
                            <div className="flex items-center justify-between gap-2">
                                <span className="text-xs font-semibold text-app-text">
                                    Pin Delivery Location
                                </span>
                                <button
                                    type="button"
                                    onClick={handleLocateMe}
                                    disabled={locating}
                                    className="inline-flex items-center gap-1 text-xs font-medium text-app-orange hover:underline disabled:opacity-50"
                                >
                                    <CrosshairIcon className="size-3.5" />
                                    {locating ? "Locating..." : "Use Current Location"}
                                </button>
                            </div>

                            <div className="h-56 rounded-xl overflow-hidden border border-app-border relative z-0">
                                <MapContainer
                                    center={[form.lat, form.lng]}
                                    zoom={13}
                                    className="h-full w-full"
                                >
                                    <TileLayer
                                        attribution="&copy; OpenStreetMap contributors"
                                        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                                    />
                                    <RecenterMap lat={form.lat} lng={form.lng} />
                                    <LocationClickHandler
                                        onPick={(lat, lng) => {
                                            void handleMapPick(lat, lng);
                                        }}
                                    />
                                    <Marker
                                        position={[form.lat, form.lng]}
                                        icon={pinIcon}
                                        draggable
                                        eventHandlers={{
                                            dragend: (event) => {
                                                const marker = event.target as L.Marker;
                                                const pos = marker.getLatLng();
                                                void handleMapPick(pos.lat, pos.lng);
                                            },
                                        }}
                                    />
                                </MapContainer>
                            </div>

                            <div className="flex items-center justify-between gap-2 text-[11px] text-app-text-light">
                                <p>
                                    Selected coordinates:{" "}
                                    <span className="font-mono text-app-text">
                                        {form.lat}, {form.lng}
                                    </span>
                                </p>
                                {resolvingAddress && (
                                    <span className="inline-flex items-center gap-1 text-app-green font-medium">
                                        <Loader2Icon className="size-3 animate-spin" />
                                        Updating address...
                                    </span>
                                )}
                            </div>
                        </div>
                    </form>
                </div>
            )}

            {/* Saved Addresses Grid */}
            {addresses.length === 0 && !showForm ? (
                <div className="rounded-xl border border-dashed border-app-border bg-app-cream/35 p-8 text-center">
                    <div className="size-11 rounded-full bg-white border border-app-border flex-center mx-auto mb-2.5">
                        <MapPinIcon className="size-5 text-app-green/50" />
                    </div>
                    <h4 className="text-sm font-bold text-app-green mb-1">
                        No saved addresses yet
                    </h4>
                    <p className="text-xs text-app-text-light mb-4">
                        Add your home or office address for quick doorstep delivery.
                    </p>
                    <button
                        type="button"
                        onClick={openAddForm}
                        className="px-4 py-2 rounded-lg bg-app-green text-white text-xs font-semibold hover:bg-app-green-light"
                    >
                        Add Address
                    </button>
                </div>
            ) : addresses.length > 0 ? (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                    {addresses.map((addr) => {
                        const LabelIcon = getLabelIcon(addr.label);
                        const isBusy = busyId === addr._id;
                        return (
                            <div
                                key={addr._id}
                                className={`bg-white rounded-xl border p-4 flex flex-col justify-between transition-all ${
                                    addr.isDefault
                                        ? "border-app-green ring-1 ring-app-green/15"
                                        : "border-app-border hover:border-app-green/40"
                                }`}
                            >
                                <div>
                                    <div className="flex items-center justify-between gap-2 mb-2.5">
                                        <span className="inline-flex items-center gap-2 font-bold text-app-green text-sm">
                                            <span className="size-7 rounded-lg bg-app-cream flex-center">
                                                <LabelIcon className="size-3.5 text-app-orange" />
                                            </span>
                                            {addr.label}
                                        </span>

                                        {addr.isDefault && (
                                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-app-green/10 text-app-green text-[11px] font-semibold">
                                                <CheckCircle2Icon className="size-3" />
                                                Default
                                            </span>
                                        )}
                                    </div>

                                    <div className="text-xs text-app-text-light space-y-0.5 leading-relaxed">
                                        <p className="text-app-text font-medium text-sm">
                                            {addr.address}
                                        </p>
                                        <p>
                                            {addr.city}, {addr.state} {addr.zip}
                                        </p>
                                    </div>
                                </div>

                                <div className="mt-4 pt-3 border-t border-app-border/70 flex items-center justify-between gap-2">
                                    {!addr.isDefault ? (
                                        <button
                                            type="button"
                                            disabled={isBusy}
                                            onClick={() => handleSetDefault(addr._id)}
                                            className="text-xs font-semibold text-app-green hover:text-app-orange transition-colors disabled:opacity-50"
                                        >
                                            Set as Default
                                        </button>
                                    ) : (
                                        <span className="text-[11px] text-app-text-light">
                                            Primary delivery location
                                        </span>
                                    )}

                                    <div className="flex items-center gap-1.5">
                                        <button
                                            type="button"
                                            disabled={isBusy}
                                            onClick={() => openEditForm(addr)}
                                            aria-label="Edit address"
                                            className="p-1.5 rounded-lg border border-app-border hover:border-app-green text-app-text-light hover:text-app-green transition-colors disabled:opacity-50"
                                        >
                                            <PencilIcon className="size-3.5" />
                                        </button>
                                        <button
                                            type="button"
                                            disabled={isBusy}
                                            onClick={() => handleDelete(addr._id)}
                                            aria-label="Delete address"
                                            className="p-1.5 rounded-lg border border-app-border hover:border-app-error text-app-text-light hover:text-app-error transition-colors disabled:opacity-50"
                                        >
                                            <Trash2Icon className="size-3.5" />
                                        </button>
                                    </div>
                                </div>
                            </div>
                        );
                    })}
                </div>
            ) : null}
        </div>
    );
};

export default AddressManager;
