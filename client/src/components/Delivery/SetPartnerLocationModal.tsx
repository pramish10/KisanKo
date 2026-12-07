import { useState } from "react";
import { CrosshairIcon, Loader2Icon, MapPinIcon, XIcon } from "lucide-react";
import { MapContainer, Marker, TileLayer, useMapEvents } from "react-leaflet";
import "leaflet/dist/leaflet.css";
import toast from "react-hot-toast";
import { riderMapIcon } from "../../utils/mapIcons";
import MapBoundsHelper from "../MapBoundsHelper";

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
    const [saving, setSaving] = useState(false);

    const handleUseGps = () => {
        if (!navigator.geolocation) {
            toast.error("Geolocation is not supported by your browser");
            return;
        }
        setLocating(true);
        navigator.geolocation.getCurrentPosition(
            (pos) => {
                setLat(Number(pos.coords.latitude.toFixed(5)));
                setLng(Number(pos.coords.longitude.toFixed(5)));
                setLocating(false);
                toast.success("Located your GPS coordinates");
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
                                <MapBoundsHelper points={[[lat, lng]]} maxZoom={15} />
                                <ClickPicker
                                    onPick={(newLat, newLng) => {
                                        setLat(newLat);
                                        setLng(newLng);
                                    }}
                                />
                                <Marker position={[lat, lng]} icon={riderMapIcon("You", true)} />
                            </MapContainer>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            <div>
                                <label className="block text-xs font-semibold text-zinc-700 mb-1">
                                    Area / Landmark Label
                                </label>
                                <input
                                    type="text"
                                    value={address}
                                    onChange={(e) => setAddress(e.target.value)}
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
