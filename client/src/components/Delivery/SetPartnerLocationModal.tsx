import { useEffect, useRef, useState } from "react";
import { CrosshairIcon, Loader2Icon, MapPinIcon, XIcon } from "lucide-react";
import { MapContainer, Marker, TileLayer, useMap, useMapEvents } from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import toast from "react-hot-toast";
import { riderMapIcon } from "../../utils/mapIcons";
import { reverseGeocode } from "../../utils/reverseGeocode";

interface SetPartnerLocationModalProps {
    initialLat: number;
    initialLng: number;
    initialAddress?: string;
    onClose: () => void;
    onSave: (lat: number, lng: number, address: string) => Promise<void>;
}

function ClickPicker({ onPick }: { onPick: (lat: number, lng: number) => void }) {
    useMapEvents({
        click(e) {
            onPick(Number(e.latlng.lat.toFixed(5)), Number(e.latlng.lng.toFixed(5)));
        },
    });
    return null;
}

function RecenterPartnerMap({ lat, lng }: { lat: number; lng: number }) {
    const map = useMap();

    useEffect(() => {
        const timer = window.setTimeout(() => {
            map.invalidateSize();
        }, 120);
        return () => window.clearTimeout(timer);
    }, [map]);

    useEffect(() => {
        map.setView([lat, lng], map.getZoom());
    }, [lat, lng, map]);

    return null;
}

export default function SetPartnerLocationModal({
    initialLat,
    initialLng,
    initialAddress = "",
    onClose,
    onSave,
}: SetPartnerLocationModalProps) {
    const [lat, setLat] = useState(initialLat || 27.7172);
    const [lng, setLng] = useState(initialLng || 85.324);
    const [address, setAddress] = useState(initialAddress || "Kathmandu, Nepal");
    const [locating, setLocating] = useState(false);
    const [resolvingAddress, setResolvingAddress] = useState(false);
    const [saving, setSaving] = useState(false);
    const geocodeAbortRef = useRef<AbortController | null>(null);

    useEffect(() => {
        return () => {
            geocodeAbortRef.current?.abort();
        };
    }, []);

    const handlePickLocation = async (newLat: number, newLng: number) => {
        const roundedLat = Number(newLat.toFixed(5));
        const roundedLng = Number(newLng.toFixed(5));

        setLat(roundedLat);
        setLng(roundedLng);

        geocodeAbortRef.current?.abort();
        const controller = new AbortController();
        geocodeAbortRef.current = controller;
        setResolvingAddress(true);

        try {
            const resolved = await reverseGeocode(roundedLat, roundedLng, controller.signal);
            if (resolved.formattedAddress) {
                setAddress(resolved.formattedAddress);
                toast.success("Area name filled from map location", {
                    id: "delivery-map-geocode",
                });
            }
        } catch (error) {
            if (error instanceof DOMException && error.name === "AbortError") {
                return;
            }
            toast.error("Could not auto-fill area name for this pin. Please enter manually.", {
                id: "delivery-map-geocode",
            });
        } finally {
            if (geocodeAbortRef.current === controller) {
                setResolvingAddress(false);
            }
        }
    };

    const handleUseGps = () => {
        if (!navigator.geolocation) {
            toast.error("Geolocation is not supported by your browser");
            return;
        }
        setLocating(true);
        navigator.geolocation.getCurrentPosition(
            (pos) => {
                setLocating(false);
                void handlePickLocation(pos.coords.latitude, pos.coords.longitude);
            },
            () => {
                setLocating(false);
                toast.error("Unable to get GPS location. Click on the map to pin your location.");
            }
        );
    };

    const handleSubmit = async () => {
        setSaving(true);
        try {
            await onSave(lat, lng, address);
        } finally {
            setSaving(false);
        }
    };

    return (
        <>
            <div
                className="fixed inset-0 bg-black/45 backdrop-blur-xs z-50"
                onClick={() => !saving && onClose()}
            />
            <div className="fixed inset-0 z-50 flex-center p-4">
                <div className="bg-white rounded-2xl border border-app-border shadow-2xl w-full max-w-lg overflow-hidden animate-fade-in">
                    <div className="px-5 py-4 border-b border-app-border flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                            <MapPinIcon className="size-5 text-app-green" />
                            <div>
                                <h3 className="text-base font-bold text-zinc-900">
                                    Set Your Current Location
                                </h3>
                                <p className="text-xs text-zinc-500">
                                    Used to find nearby orders and show sellers your distance
                                </p>
                            </div>
                        </div>
                        <button
                            type="button"
                            disabled={saving}
                            onClick={onClose}
                            className="p-1 text-zinc-400 hover:text-zinc-700 cursor-pointer"
                        >
                            <XIcon className="size-4" />
                        </button>
                    </div>

                    <div className="p-5 space-y-3.5">
                        <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-medium text-zinc-600">
                                Click anywhere on the map to move your pin
                            </span>
                            <button
                                type="button"
                                onClick={handleUseGps}
                                disabled={locating}
                                className="inline-flex items-center gap-1 text-xs font-semibold text-app-orange hover:underline cursor-pointer disabled:opacity-50"
                            >
                                <CrosshairIcon className="size-3.5" />
                                {locating ? "Locating..." : "Use My GPS"}
                            </button>
                        </div>

                        <div className="h-64 rounded-xl overflow-hidden border border-app-border relative z-0">
                            <MapContainer center={[lat, lng]} zoom={14} className="h-full w-full">
                                <TileLayer
                                    attribution="&copy; OpenStreetMap contributors"
                                    url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                                />
                                <RecenterPartnerMap lat={lat} lng={lng} />
                                <ClickPicker
                                    onPick={(newLat, newLng) => {
                                        void handlePickLocation(newLat, newLng);
                                    }}
                                />
                                <Marker
                                    position={[lat, lng]}
                                    icon={riderMapIcon("You", true)}
                                    draggable
                                    eventHandlers={{
                                        dragend: (event) => {
                                            const marker = event.target as L.Marker;
                                            const pos = marker.getLatLng();
                                            void handlePickLocation(pos.lat, pos.lng);
                                        },
                                    }}
                                />
                            </MapContainer>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            <div>
                                <div className="flex items-center justify-between gap-2 mb-1">
                                    <label className="block text-xs font-semibold text-zinc-700">
                                        Area / Landmark Label
                                    </label>
                                    {resolvingAddress && (
                                        <span className="inline-flex items-center gap-1 text-[11px] text-app-green font-medium">
                                            <Loader2Icon className="size-3 animate-spin" />
                                            Updating...
                                        </span>
                                    )}
                                </div>
                                <input
                                    type="text"
                                    value={address}
                                    onChange={(e) => {
                                        geocodeAbortRef.current?.abort();
                                        setResolvingAddress(false);
                                        setAddress(e.target.value);
                                    }}
                                    placeholder="e.g. Baneshwor, Kathmandu"
                                    className="w-full px-3 py-2 rounded-lg border border-app-border text-xs focus:border-app-green outline-none"
                                />
                            </div>
                            <div>
                                <label className="block text-xs font-semibold text-zinc-700 mb-1">
                                    Coordinates
                                </label>
                                <div className="px-3 py-2 rounded-lg bg-app-cream/60 border border-app-border text-xs font-mono text-zinc-700">
                                    {lat.toFixed(5)}, {lng.toFixed(5)}
                                </div>
                            </div>
                        </div>

                        <div className="flex items-center justify-end gap-2 pt-2">
                            <button
                                type="button"
                                disabled={saving}
                                onClick={onClose}
                                className="px-4 py-2 rounded-xl border border-app-border text-xs font-semibold text-zinc-700 hover:bg-app-cream cursor-pointer"
                            >
                                Cancel
                            </button>
                            <button
                                type="button"
                                disabled={saving}
                                onClick={handleSubmit}
                                className="px-5 py-2 rounded-xl bg-app-green hover:bg-app-green-light text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                            >
                                {saving && <Loader2Icon className="size-3.5 animate-spin" />}
                                Save Location
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        </>
    );
}
