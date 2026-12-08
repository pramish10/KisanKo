import { useCallback, useEffect, useState, type FormEvent } from "react";
import {
    BikeIcon,
    CalendarIcon,
    CarIcon,
    EyeIcon,
    EyeOffIcon,
    KeyRoundIcon,
    LockIcon,
    MailIcon,
    MapPinIcon,
    NavigationIcon,
    PackageIcon,
    PhoneIcon,
    RefreshCwIcon,
    ShieldCheckIcon,
    StoreIcon,
    TruckIcon,
    UserIcon,
    XIcon,
} from "lucide-react";
import { MapContainer, Marker, Popup, TileLayer, useMap } from "react-leaflet";
import "leaflet/dist/leaflet.css";
import toast from "react-hot-toast";
import { useAppContext } from "../../context/AppContext";
import type { Address, GeoLocation } from "../../types";
import { customerMapIcon, riderMapIcon, sellerMapIcon } from "../../utils/mapIcons";
import MapBoundsHelper from "../MapBoundsHelper";

function ProfileMapFocus({ coords }: { coords: [number, number] | null }) {
    const map = useMap();
    useEffect(() => {
        if (!coords) return;
        map.flyTo(coords, 15, { duration: 0.5 });
    }, [coords, map]);
    return null;
}

export type AdminProfileRole = "customer" | "seller" | "delivery";

interface AdminProfileDetails {
    _id: string;
    name: string;
    email: string;
    phone?: string;
    isActive: boolean;
    createdAt?: string | null;
    updatedAt?: string | null;
    // Customer-specific
    orderCount?: number;
    addresses?: Address[];
    // Seller-specific
    shopName?: string;
    // Delivery-specific
    vehicleType?: "bike" | "scooter" | "car";
    isAvailable?: boolean;
    deliveryCount?: number;
    // Seller & Delivery shared
    location?: GeoLocation;
    isEnvAccount?: boolean;
}

interface AdminProfileModalProps {
    role: AdminProfileRole;
    profileId: string | null;
    onClose: () => void;
    onPasswordChanged?: () => void;
}

const ROLE_META: Record<
    AdminProfileRole,
    { label: string; endpoint: string; dataKey: "user" | "seller" | "partner" }
> = {
    customer: {
        label: "Customer",
        endpoint: "/api/admin/users",
        dataKey: "user",
    },
    seller: {
        label: "Seller",
        endpoint: "/api/admin/sellers",
        dataKey: "seller",
    },
    delivery: {
        label: "Delivery Partner",
        endpoint: "/api/admin/delivery-partners",
        dataKey: "partner",
    },
};

export default function AdminProfileModal({
    role,
    profileId,
    onClose,
    onPasswordChanged,
}: AdminProfileModalProps) {
    if (!profileId) return null;

    return (
        <AdminProfileModalContent
            key={`${role}-${profileId}`}
            role={role}
            profileId={profileId}
            onClose={onClose}
            onPasswordChanged={onPasswordChanged}
        />
    );
}

interface AdminProfileModalContentProps {
    role: AdminProfileRole;
    profileId: string;
    onClose: () => void;
    onPasswordChanged?: () => void;
}

function AdminProfileModalContent({
    role,
    profileId,
    onClose,
    onPasswordChanged,
}: AdminProfileModalContentProps) {
    const { axios } = useAppContext();
    const [profile, setProfile] = useState<AdminProfileDetails | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    const [newPassword, setNewPassword] = useState("");
    const [confirmPassword, setConfirmPassword] = useState("");
    const [showPassword, setShowPassword] = useState(false);
    const [savingPassword, setSavingPassword] = useState(false);
    const [refreshingProfile, setRefreshingProfile] = useState(false);
    const [focusedCoords, setFocusedCoords] = useState<[number, number] | null>(null);

    const meta = ROLE_META[role];

    const refreshDetails = useCallback(async () => {
        setRefreshingProfile(true);
        try {
            const { data } = await axios.get(`${meta.endpoint}/${profileId}`);
            if (data.success && data[meta.dataKey]) {
                setProfile(data[meta.dataKey]);
            }
        } catch {
            // ignore silent refresh errors
        } finally {
            setRefreshingProfile(false);
        }
    }, [axios, meta.dataKey, meta.endpoint, profileId]);

    useEffect(() => {
        let cancelled = false;
        const fetchDetails = async () => {
            try {
                const { data } = await axios.get(`${meta.endpoint}/${profileId}`);
                if (cancelled) return;

                if (data.success && data[meta.dataKey]) {
                    setProfile(data[meta.dataKey]);
                } else {
                    setError(data.message || `Failed to load ${meta.label.toLowerCase()} details`);
                }
            } catch (err) {
                if (cancelled) return;
                const message = err instanceof Error ? err.message : "Something went wrong";
                setError(message);
            } finally {
                if (!cancelled) {
                    setLoading(false);
                }
            }
        };

        fetchDetails();
        return () => {
            cancelled = true;
        };
    }, [axios, meta.dataKey, meta.endpoint, meta.label, profileId]);

    useEffect(() => {
        const onKeyDown = (e: KeyboardEvent) => {
            if (e.key === "Escape") onClose();
        };
        window.addEventListener("keydown", onKeyDown);
        return () => window.removeEventListener("keydown", onKeyDown);
    }, [onClose]);

    const handleChangePassword = async (e: FormEvent) => {
        e.preventDefault();
        if (!newPassword || !confirmPassword) {
            toast.error("Please enter and confirm the new password");
            return;
        }
        if (newPassword.length < 6) {
            toast.error("New password must be at least 6 characters");
            return;
        }
        if (newPassword !== confirmPassword) {
            toast.error("Passwords do not match");
            return;
        }

        try {
            setSavingPassword(true);
            const targetId = profile?._id || profileId;
            const { data } = await axios.patch(`${meta.endpoint}/${targetId}/password`, {
                newPassword,
            });
            if (data.success) {
                toast.success(data.message || "Password updated successfully");
                setNewPassword("");
                setConfirmPassword("");
                setShowPassword(false);
                // If an env-only account was persisted to DB on password update, sync its ID
                if (data.seller && role === "seller") {
                    setProfile((prev) =>
                        prev ? { ...prev, ...data.seller, isEnvAccount: false } : data.seller
                    );
                } else if (data.partner && role === "delivery") {
                    setProfile((prev) =>
                        prev ? { ...prev, ...data.partner, isEnvAccount: false } : data.partner
                    );
                }
                onPasswordChanged?.();
            } else {
                toast.error(data.message || "Failed to update password");
            }
        } catch (err) {
            const message = err instanceof Error ? err.message : "Something went wrong";
            toast.error(message);
        } finally {
            setSavingPassword(false);
        }
    };

    const RoleIcon = role === "seller" ? StoreIcon : role === "delivery" ? TruckIcon : UserIcon;

    const hasValidCoords = (lat?: number, lng?: number) =>
        typeof lat === "number" &&
        typeof lng === "number" &&
        Number.isFinite(lat) &&
        Number.isFinite(lng) &&
        !(lat === 0 && lng === 0);

    return (
        <>
            <div
                className="fixed inset-0 bg-black/45 backdrop-blur-xs z-50"
                onClick={onClose}
            />
            <div className="fixed inset-0 z-50 flex-center p-4 pointer-events-none">
                <div
                    role="dialog"
                    aria-modal="true"
                    aria-label={`${meta.label} profile details`}
                    className="pointer-events-auto bg-white rounded-2xl w-full max-w-2xl max-h-[90vh] flex flex-col border border-app-border shadow-xl animate-fade-in overflow-hidden"
                >
                    {/* Header */}
                    <div className="px-6 py-4 border-b border-app-border flex items-center justify-between gap-3 bg-app-cream/40">
                        <div className="flex items-center gap-3 min-w-0">
                            <div className="size-11 rounded-full bg-app-green text-white font-semibold text-base flex-center shrink-0">
                                {profile?.name ? (
                                    profile.name.charAt(0).toUpperCase()
                                ) : (
                                    <RoleIcon className="size-5" />
                                )}
                            </div>
                            <div className="min-w-0">
                                <div className="flex items-center gap-2 flex-wrap">
                                    <h2 className="text-base sm:text-lg font-semibold text-zinc-900 truncate">
                                        {profile?.name || `${meta.label} Profile`}
                                    </h2>
                                    <span className="px-2 py-0.5 text-[11px] font-semibold rounded-full bg-app-green/10 text-app-green">
                                        {meta.label}
                                    </span>
                                    {profile && (
                                        <span
                                            className={`px-2 py-0.5 text-[11px] font-semibold rounded-full ${
                                                profile.isActive
                                                    ? "bg-green-100 text-green-700"
                                                    : "bg-red-100 text-red-700"
                                            }`}
                                        >
                                            {profile.isActive ? "Account Active" : "Deactivated"}
                                        </span>
                                    )}
                                    {role === "delivery" && profile && (
                                        <span
                                            className={`px-2 py-0.5 text-[11px] font-semibold rounded-full ${
                                                profile.isAvailable !== false
                                                    ? "bg-teal-100 text-teal-800"
                                                    : "bg-zinc-200 text-zinc-700"
                                            }`}
                                        >
                                            {profile.isAvailable !== false
                                                ? "Rider Active"
                                                : "Rider Inactive"}
                                        </span>
                                    )}
                                    {profile?.isEnvAccount && (
                                        <span className="px-2 py-0.5 text-[11px] font-semibold rounded-full bg-orange-100 text-orange-700">
                                            Env Configured
                                        </span>
                                    )}
                                </div>
                                {profile?.email && (
                                    <p className="text-xs text-zinc-500 truncate mt-0.5">
                                        {profile.email}
                                    </p>
                                )}
                            </div>
                        </div>
                        <button
                            type="button"
                            onClick={onClose}
                            aria-label="Close profile dialog"
                            className="p-2 rounded-lg text-zinc-500 hover:text-zinc-800 hover:bg-white transition-colors cursor-pointer shrink-0"
                        >
                            <XIcon className="size-5" />
                        </button>
                    </div>

                    {/* Body */}
                    <div className="p-6 overflow-y-auto space-y-6">
                        {loading ? (
                            <div className="py-12 flex flex-col items-center justify-center gap-3 text-zinc-500">
                                <div className="size-8 rounded-full border-2 border-app-green border-t-transparent animate-spin" />
                                <p className="text-sm">Loading profile information...</p>
                            </div>
                        ) : error ? (
                            <div className="py-10 text-center space-y-2">
                                <p className="text-sm font-medium text-red-600">{error}</p>
                                <button
                                    type="button"
                                    onClick={onClose}
                                    className="px-4 py-2 text-xs font-semibold rounded-lg border border-app-border text-zinc-700 hover:bg-zinc-50 cursor-pointer"
                                >
                                    Close
                                </button>
                            </div>
                        ) : profile ? (
                            <>
                                {/* Basic Information */}
                                <section className="space-y-3">
                                    <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-500">
                                        Account Information
                                    </h3>
                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                        <div className="p-3.5 rounded-xl bg-app-cream/35 border border-app-border/70">
                                            <p className="text-[11px] font-medium text-zinc-500 flex items-center gap-1.5">
                                                <UserIcon className="size-3.5 text-app-green" />
                                                Full Name
                                            </p>
                                            <p className="text-sm font-semibold text-zinc-900 mt-1 break-words">
                                                {profile.name}
                                            </p>
                                        </div>

                                        <div className="p-3.5 rounded-xl bg-app-cream/35 border border-app-border/70">
                                            <p className="text-[11px] font-medium text-zinc-500 flex items-center gap-1.5">
                                                <MailIcon className="size-3.5 text-app-green" />
                                                Email Address
                                            </p>
                                            <p className="text-sm font-semibold text-zinc-900 mt-1 break-all">
                                                {profile.email}
                                            </p>
                                        </div>

                                        <div className="p-3.5 rounded-xl bg-app-cream/35 border border-app-border/70">
                                            <p className="text-[11px] font-medium text-zinc-500 flex items-center gap-1.5">
                                                <PhoneIcon className="size-3.5 text-app-green" />
                                                Phone Number
                                            </p>
                                            <p className="text-sm font-semibold text-zinc-900 mt-1">
                                                {profile.phone ? (
                                                    profile.phone
                                                ) : (
                                                    <span className="text-zinc-400 font-normal">
                                                        Not provided
                                                    </span>
                                                )}
                                            </p>
                                        </div>

                                        {role === "seller" && (
                                            <div className="p-3.5 rounded-xl bg-app-cream/35 border border-app-border/70">
                                                <p className="text-[11px] font-medium text-zinc-500 flex items-center gap-1.5">
                                                    <StoreIcon className="size-3.5 text-app-orange" />
                                                    Shop / Farm Name
                                                </p>
                                                <p className="text-sm font-semibold text-zinc-900 mt-1 break-words">
                                                    {profile.shopName || (
                                                        <span className="text-zinc-400 font-normal">
                                                            Not set
                                                        </span>
                                                    )}
                                                </p>
                                            </div>
                                        )}

                                        {role === "delivery" && (
                                            <div className="p-3.5 rounded-xl bg-app-cream/35 border border-app-border/70">
                                                <p className="text-[11px] font-medium text-zinc-500 flex items-center gap-1.5">
                                                    {profile.vehicleType === "car" ? (
                                                        <CarIcon className="size-3.5 text-app-orange" />
                                                    ) : (
                                                        <BikeIcon className="size-3.5 text-app-orange" />
                                                    )}
                                                    Vehicle Type
                                                </p>
                                                <p className="text-sm font-semibold text-zinc-900 mt-1 capitalize">
                                                    {profile.vehicleType || "bike"}
                                                </p>
                                            </div>
                                        )}

                                        {role === "customer" && (
                                            <div className="p-3.5 rounded-xl bg-app-cream/35 border border-app-border/70">
                                                <p className="text-[11px] font-medium text-zinc-500 flex items-center gap-1.5">
                                                    <PackageIcon className="size-3.5 text-app-orange" />
                                                    Total Orders
                                                </p>
                                                <p className="text-sm font-semibold text-zinc-900 mt-1">
                                                    {profile.orderCount ?? 0}
                                                </p>
                                            </div>
                                        )}

                                        {role === "delivery" && (
                                            <div className="p-3.5 rounded-xl bg-app-cream/35 border border-app-border/70">
                                                <p className="text-[11px] font-medium text-zinc-500 flex items-center gap-1.5">
                                                    <PackageIcon className="size-3.5 text-app-orange" />
                                                    Assigned Deliveries
                                                </p>
                                                <p className="text-sm font-semibold text-zinc-900 mt-1">
                                                    {profile.deliveryCount ?? 0}
                                                </p>
                                            </div>
                                        )}

                                        <div className="p-3.5 rounded-xl bg-app-cream/35 border border-app-border/70">
                                            <p className="text-[11px] font-medium text-zinc-500 flex items-center gap-1.5">
                                                <CalendarIcon className="size-3.5 text-app-green" />
                                                Joined
                                            </p>
                                            <p className="text-sm font-semibold text-zinc-900 mt-1">
                                                {profile.createdAt
                                                    ? new Date(profile.createdAt).toLocaleDateString(
                                                          "en-US",
                                                          {
                                                              year: "numeric",
                                                              month: "short",
                                                              day: "numeric",
                                                          }
                                                      )
                                                    : "Env Default Account"}
                                            </p>
                                        </div>
                                    </div>
                                </section>

                                {/* Address / Location Section (In-App Interactive Map) */}
                                <section className="space-y-3">
                                    <div className="flex items-center justify-between gap-2">
                                        <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-500 flex items-center gap-1.5">
                                            <MapPinIcon className="size-3.5 text-app-orange" />
                                            {role === "customer"
                                                ? `Saved Addresses & Map (${profile.addresses?.length ?? 0})`
                                                : role === "seller"
                                                  ? "Store / Pickup Location (In-App Map)"
                                                  : "Live Partner Location (In-App Map)"}
                                        </h3>
                                        <button
                                            type="button"
                                            disabled={refreshingProfile}
                                            onClick={refreshDetails}
                                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-app-border text-[11px] font-semibold text-zinc-600 hover:border-app-green hover:text-app-green transition-colors cursor-pointer disabled:opacity-50"
                                        >
                                            <RefreshCwIcon
                                                className={`size-3 ${refreshingProfile ? "animate-spin" : ""}`}
                                            />
                                            Refresh Location
                                        </button>
                                    </div>

                                    {role === "customer" ? (
                                        profile.addresses && profile.addresses.length > 0 ? (
                                            <div className="space-y-3">
                                                {(() => {
                                                    const mappable = profile.addresses.filter((a) =>
                                                        hasValidCoords(a.lat, a.lng)
                                                    );
                                                    if (mappable.length === 0) return null;
                                                    const pts: [number, number][] = mappable.map(
                                                        (a) => [a.lat, a.lng]
                                                    );
                                                    return (
                                                        <div className="h-56 rounded-xl overflow-hidden border border-app-border relative z-0">
                                                            <MapContainer
                                                                center={pts[0]}
                                                                zoom={14}
                                                                className="h-full w-full"
                                                            >
                                                                <TileLayer
                                                                    attribution="&copy; OpenStreetMap contributors"
                                                                    url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                                                                />
                                                                {pts.length > 1 && (
                                                                    <MapBoundsHelper points={pts} />
                                                                )}
                                                                <ProfileMapFocus
                                                                    coords={focusedCoords}
                                                                />
                                                                {mappable.map((addr) => (
                                                                    <Marker
                                                                        key={addr._id}
                                                                        position={[
                                                                            addr.lat,
                                                                            addr.lng,
                                                                        ]}
                                                                        icon={customerMapIcon(
                                                                            addr.label ||
                                                                                profile.name.split(
                                                                                    " "
                                                                                )[0]
                                                                        )}
                                                                    >
                                                                        <Popup>
                                                                            <div className="text-xs">
                                                                                <p className="font-bold text-orange-700">
                                                                                    {profile.name} (
                                                                                    {addr.label ||
                                                                                        "Home"}
                                                                                    )
                                                                                </p>
                                                                                <p className="text-zinc-600">
                                                                                    {addr.address},{" "}
                                                                                    {addr.city}
                                                                                </p>
                                                                            </div>
                                                                        </Popup>
                                                                    </Marker>
                                                                ))}
                                                            </MapContainer>
                                                        </div>
                                                    );
                                                })()}

                                                <div className="space-y-2.5">
                                                    {profile.addresses.map((addr) => (
                                                        <div
                                                            key={addr._id}
                                                            className="p-3.5 rounded-xl border border-app-border bg-white flex flex-col sm:flex-row sm:items-start justify-between gap-2"
                                                        >
                                                            <div className="space-y-1">
                                                                <div className="flex items-center gap-2 flex-wrap">
                                                                    <span className="text-xs font-semibold text-app-green">
                                                                        {addr.label || "Home"}
                                                                    </span>
                                                                    {addr.isDefault && (
                                                                        <span className="px-2 py-0.5 text-[10px] font-semibold rounded-full bg-green-100 text-green-700">
                                                                            Default
                                                                        </span>
                                                                    )}
                                                                </div>
                                                                <p className="text-sm text-zinc-800">
                                                                    {addr.address}
                                                                </p>
                                                                <p className="text-xs text-zinc-500">
                                                                    {[addr.city, addr.state, addr.zip]
                                                                        .filter(Boolean)
                                                                        .join(", ")}
                                                                </p>
                                                                {hasValidCoords(
                                                                    addr.lat,
                                                                    addr.lng
                                                                ) && (
                                                                    <p className="text-[11px] font-mono text-zinc-400">
                                                                        {addr.lat.toFixed(5)},{" "}
                                                                        {addr.lng.toFixed(5)}
                                                                    </p>
                                                                )}
                                                            </div>
                                                            {hasValidCoords(addr.lat, addr.lng) && (
                                                                <button
                                                                    type="button"
                                                                    onClick={() =>
                                                                        setFocusedCoords([
                                                                            addr.lat,
                                                                            addr.lng,
                                                                        ])
                                                                    }
                                                                    className="inline-flex items-center gap-1 text-xs font-semibold text-app-green hover:underline shrink-0 cursor-pointer"
                                                                >
                                                                    <NavigationIcon className="size-3" />
                                                                    Focus Map
                                                                </button>
                                                            )}
                                                        </div>
                                                    ))}
                                                </div>
                                            </div>
                                        ) : (
                                            <div className="p-4 rounded-xl border border-dashed border-app-border text-xs text-zinc-500 text-center">
                                                No saved delivery addresses on file for this
                                                customer.
                                            </div>
                                        )
                                    ) : (
                                        <div className="space-y-3">
                                            {hasValidCoords(
                                                profile.location?.lat,
                                                profile.location?.lng
                                            ) && (
                                                <div className="h-56 rounded-xl overflow-hidden border border-app-border relative z-0">
                                                    <MapContainer
                                                        center={[
                                                            profile.location!.lat,
                                                            profile.location!.lng,
                                                        ]}
                                                        zoom={14}
                                                        className="h-full w-full"
                                                    >
                                                        <TileLayer
                                                            attribution="&copy; OpenStreetMap contributors"
                                                            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                                                        />
                                                        <ProfileMapFocus
                                                            coords={
                                                                focusedCoords || [
                                                                    profile.location!.lat,
                                                                    profile.location!.lng,
                                                                ]
                                                            }
                                                        />
                                                        <Marker
                                                            position={[
                                                                profile.location!.lat,
                                                                profile.location!.lng,
                                                            ]}
                                                            icon={
                                                                role === "seller"
                                                                    ? sellerMapIcon(
                                                                          profile.shopName ||
                                                                              profile.name
                                                                      )
                                                                    : riderMapIcon(
                                                                          profile.name,
                                                                          true
                                                                      )
                                                            }
                                                        >
                                                            <Popup>
                                                                <div className="text-xs">
                                                                    <p className="font-bold text-zinc-900">
                                                                        {role === "seller"
                                                                            ? profile.shopName ||
                                                                              profile.name
                                                                            : profile.name}
                                                                    </p>
                                                                    <p className="text-zinc-600">
                                                                        {profile.location
                                                                            ?.address ||
                                                                            "Kathmandu"}
                                                                    </p>
                                                                </div>
                                                            </Popup>
                                                        </Marker>
                                                    </MapContainer>
                                                </div>
                                            )}

                                            <div className="p-4 rounded-xl border border-app-border bg-white flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                                                <div className="space-y-1">
                                                    <p className="text-sm font-medium text-zinc-900">
                                                        {profile.location?.address ||
                                                            "Location not set"}
                                                    </p>
                                                    {hasValidCoords(
                                                        profile.location?.lat,
                                                        profile.location?.lng
                                                    ) && (
                                                        <p className="text-xs font-mono text-zinc-500">
                                                            Coordinates:{" "}
                                                            {profile.location!.lat.toFixed(5)},{" "}
                                                            {profile.location!.lng.toFixed(5)}
                                                        </p>
                                                    )}
                                                    {role === "delivery" &&
                                                        profile.location?.updatedAt && (
                                                            <p className="text-[11px] text-zinc-400">
                                                                Last updated:{" "}
                                                                {new Date(
                                                                    profile.location.updatedAt
                                                                ).toLocaleString()}
                                                            </p>
                                                        )}
                                                </div>
                                                {hasValidCoords(
                                                    profile.location?.lat,
                                                    profile.location?.lng
                                                ) && (
                                                    <button
                                                        type="button"
                                                        onClick={() =>
                                                            setFocusedCoords([
                                                                profile.location!.lat,
                                                                profile.location!.lng,
                                                            ])
                                                        }
                                                        className="inline-flex items-center gap-1 text-xs font-semibold text-app-green hover:underline shrink-0 cursor-pointer"
                                                    >
                                                        <NavigationIcon className="size-3.5" />
                                                        Recenter Map
                                                    </button>
                                                )}
                                            </div>
                                        </div>
                                    )}
                                </section>

                                {/* Admin Password Reset Section */}
                                <section className="p-4 sm:p-5 rounded-2xl bg-app-cream/40 border border-app-border space-y-4">
                                    <div className="flex items-start gap-3">
                                        <div className="size-9 rounded-xl bg-app-green/10 text-app-green flex-center shrink-0">
                                            <KeyRoundIcon className="size-4.5" />
                                        </div>
                                        <div>
                                            <h3 className="text-sm font-semibold text-zinc-900 flex items-center gap-1.5">
                                                Change Password
                                                <ShieldCheckIcon className="size-4 text-app-green" />
                                            </h3>
                                            <p className="text-xs text-zinc-500 mt-0.5">
                                                Set a new password for{" "}
                                                <span className="font-medium text-zinc-700">
                                                    {profile.name}
                                                </span>{" "}
                                                directly — no current password required.
                                            </p>
                                        </div>
                                    </div>

                                    <form onSubmit={handleChangePassword} className="space-y-3">
                                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                            <div>
                                                <label className="block text-xs font-semibold text-zinc-700 mb-1.5">
                                                    New Password
                                                </label>
                                                <div className="relative">
                                                    <LockIcon className="size-4 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
                                                    <input
                                                        type={showPassword ? "text" : "password"}
                                                        value={newPassword}
                                                        onChange={(e) =>
                                                            setNewPassword(e.target.value)
                                                        }
                                                        minLength={6}
                                                        required
                                                        placeholder="Min 6 characters"
                                                        className="w-full pl-9 pr-9 py-2.5 text-sm rounded-xl bg-white border border-app-border focus:border-app-green outline-none"
                                                    />
                                                    <button
                                                        type="button"
                                                        onClick={() => setShowPassword((p) => !p)}
                                                        aria-label="Toggle password visibility"
                                                        className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-zinc-700 cursor-pointer"
                                                    >
                                                        {showPassword ? (
                                                            <EyeOffIcon className="size-4" />
                                                        ) : (
                                                            <EyeIcon className="size-4" />
                                                        )}
                                                    </button>
                                                </div>
                                            </div>

                                            <div>
                                                <label className="block text-xs font-semibold text-zinc-700 mb-1.5">
                                                    Confirm New Password
                                                </label>
                                                <div className="relative">
                                                    <LockIcon className="size-4 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
                                                    <input
                                                        type={showPassword ? "text" : "password"}
                                                        value={confirmPassword}
                                                        onChange={(e) =>
                                                            setConfirmPassword(e.target.value)
                                                        }
                                                        minLength={6}
                                                        required
                                                        placeholder="Re-enter new password"
                                                        className="w-full pl-9 pr-3 py-2.5 text-sm rounded-xl bg-white border border-app-border focus:border-app-green outline-none"
                                                    />
                                                </div>
                                            </div>
                                        </div>

                                        <div className="flex items-center justify-end gap-2 pt-1">
                                            <button
                                                type="submit"
                                                disabled={savingPassword}
                                                className="px-5 py-2.5 bg-app-green text-white text-xs font-semibold rounded-xl hover:bg-app-green-light transition-colors disabled:opacity-60 cursor-pointer"
                                            >
                                                {savingPassword
                                                    ? "Updating Password..."
                                                    : "Update Password"}
                                            </button>
                                        </div>
                                    </form>
                                </section>
                            </>
                        ) : null}
                    </div>
                </div>
            </div>
        </>
    );
}
