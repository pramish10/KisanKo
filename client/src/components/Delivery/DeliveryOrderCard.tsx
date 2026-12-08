import { useMemo, useState } from "react";
import {
    CheckCircleIcon,
    ClockIcon,
    Loader2Icon,
    MapIcon,
    MapPinIcon,
    NavigationIcon,
    PhoneIcon,
    StoreIcon,
    TruckIcon,
    XCircleIcon,
} from "lucide-react";
import { MapContainer, Marker, Polyline, Popup, TileLayer } from "react-leaflet";
import "leaflet/dist/leaflet.css";
import type { GeoLocation, Order } from "../../types";
import { statusColors } from "../../assets/assets";
import { useAppContext } from "../../context/AppContext";
import { customerMapIcon, riderMapIcon, sellerMapIcon } from "../../utils/mapIcons";
import MapBoundsHelper from "../MapBoundsHelper";

interface DeliveryOrderCardProps {
    order: Order;
    tab: "requests" | "nearby" | "active" | "completed";
    partnerLocation: GeoLocation | null;
    defaultMapOpen?: boolean;
    acceptingId?: string | null;
    rejectingId?: string | null;
    onAcceptOrder?: (orderId: string) => void;
    onRejectOrder?: (orderId: string) => void;
    setOtpModal: (orderId: string) => void;
    setCancelModal: (orderId: string) => void;
}

export default function DeliveryOrderCard({
    order,
    tab,
    partnerLocation,
    defaultMapOpen = false,
    acceptingId,
    rejectingId,
    onAcceptOrder,
    onRejectOrder,
    setOtpModal,
    setCancelModal,
}: DeliveryOrderCardProps) {
    const { currency } = useAppContext();
    const [showMap, setShowMap] = useState(defaultMapOpen);

    const user =
        typeof order.user === "object" && order.user !== null
            ? order.user
            : { name: "Customer", email: "", phone: "" };

    const pickup = order.pickupLocation || {
        sellerName: "Seller",
        shopName: "KisanKo Store",
        address: "Lazimpat Road, Kathmandu 44600",
        phone: "",
        lat: 27.7215,
        lng: 85.3208,
    };

    const sellerLat = pickup.lat;
    const sellerLng = pickup.lng;
    const custLat = order.shippingAddress.lat || 27.7172;
    const custLng = order.shippingAddress.lng || 85.324;
    const partnerLat = partnerLocation?.lat || 0;
    const partnerLng = partnerLocation?.lng || 0;

    const sellerCoords: [number, number] = [sellerLat, sellerLng];
    const customerCoords: [number, number] = [custLat, custLng];
    const partnerCoords: [number, number] | null =
        partnerLat && partnerLng ? [partnerLat, partnerLng] : null;

    const mapPoints = useMemo<[number, number][]>(() => {
        const pts: [number, number][] = [
            [sellerLat, sellerLng],
            [custLat, custLng],
        ];
        if (partnerLat && partnerLng) pts.push([partnerLat, partnerLng]);
        return pts;
    }, [sellerLat, sellerLng, custLat, custLng, partnerLat, partnerLng]);

    const sellerIcon = useMemo(() => sellerMapIcon(pickup.shopName), [pickup.shopName]);
    const custIcon = useMemo(
        () => customerMapIcon(user.name ? user.name.split(" ")[0] : "Customer"),
        [user.name]
    );
    const youIcon = useMemo(() => riderMapIcon("You", true), []);

    const isAccepting = acceptingId === order._id;
    const isRejecting = rejectingId === order._id;
    const shortId = order._id.slice(-6).toUpperCase();

    return (
        <div className="bg-white rounded-2xl border border-app-border overflow-hidden shadow-xs">
            {/* Header */}
            <div className="px-5 py-4 border-b border-app-border flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2.5 flex-wrap">
                    <span className="text-sm font-mono font-semibold text-zinc-700">
                        #{shortId}
                    </span>
                    <span
                        className={`px-2.5 py-0.5 text-xs font-semibold rounded-full ${
                            tab === "requests"
                                ? "bg-orange-100 text-orange-800"
                                : tab === "nearby"
                                  ? "bg-amber-100 text-amber-800"
                                  : statusColors[order.status] || "bg-zinc-100 text-zinc-600"
                        }`}
                    >
                        {tab === "requests"
                            ? "Assigned · Pending Approval"
                            : tab === "nearby"
                              ? "Available Nearby"
                              : order.status}
                    </span>
                    {tab === "active" && order.deliveryMode && (
                        <span className="px-2 py-0.5 rounded-full bg-app-cream text-app-green text-[10px] font-semibold uppercase">
                            {order.deliveryMode === "manual"
                                ? "Assigned by Seller"
                                : "Accepted Nearby"}
                        </span>
                    )}
                </div>

                <div className="flex items-center gap-3">
                    {typeof order.distanceToPickupKm === "number" && (
                        <span className="text-xs font-semibold text-app-green bg-app-green/10 px-2.5 py-1 rounded-lg inline-flex items-center gap-1">
                            <NavigationIcon className="size-3" />
                            {order.distanceToPickupKm} km to pickup
                        </span>
                    )}
                    <span className="text-sm font-bold text-zinc-900">
                        {currency}
                        {order.total.toFixed(2)}
                    </span>
                </div>
            </div>

            {/* Body: Pickup (Specific Seller) & Dropoff (Specific Customer) */}
            <div className="px-5 py-4 space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {/* Specific Seller Pickup Card */}
                    <div className="p-3.5 rounded-xl bg-green-50/60 border border-green-200/70 space-y-1.5">
                        <div className="flex items-center justify-between gap-2">
                            <span className="text-[11px] font-bold uppercase tracking-wide text-green-800 flex items-center gap-1.5">
                                <StoreIcon className="size-3.5" />
                                Pickup · Seller Location
                            </span>
                            {typeof order.distanceToPickupKm === "number" && (
                                <span className="text-[11px] font-semibold text-green-700">
                                    {order.distanceToPickupKm} km away
                                </span>
                            )}
                        </div>
                        <p className="text-sm font-semibold text-zinc-900">{pickup.shopName}</p>
                        <p className="text-xs text-zinc-600">{pickup.address}</p>
                        {pickup.phone && (
                            <a
                                href={`tel:${pickup.phone}`}
                                className="inline-flex items-center gap-1 text-xs text-green-800 font-medium hover:underline pt-0.5"
                            >
                                <PhoneIcon className="size-3" />
                                {pickup.phone}
                            </a>
                        )}
                    </div>

                    {/* Specific Customer Dropoff Card */}
                    <div className="p-3.5 rounded-xl bg-orange-50/60 border border-orange-200/70 space-y-1.5">
                        <div className="flex items-center justify-between gap-2">
                            <span className="text-[11px] font-bold uppercase tracking-wide text-orange-800 flex items-center gap-1.5">
                                <MapPinIcon className="size-3.5" />
                                Dropoff · Customer Location
                            </span>
                            {typeof order.pickupToCustomerKm === "number" && (
                                <span className="text-[11px] font-semibold text-orange-700">
                                    {order.pickupToCustomerKm} km from store
                                </span>
                            )}
                        </div>
                        <p className="text-sm font-semibold text-zinc-900">{user.name}</p>
                        <p className="text-xs text-zinc-600">
                            {order.shippingAddress.address}, {order.shippingAddress.city}
                            {order.shippingAddress.state ? `, ${order.shippingAddress.state}` : ""}{" "}
                            {order.shippingAddress.zip}
                        </p>
                        {user.phone && (
                            <a
                                href={`tel:${user.phone}`}
                                className="inline-flex items-center gap-1 text-xs text-orange-800 font-medium hover:underline pt-0.5"
                            >
                                <PhoneIcon className="size-3" />
                                {user.phone}
                            </a>
                        )}
                    </div>
                </div>

                {/* Items summary + Map Toggle */}
                <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-xs text-zinc-500">
                        {order.items.length} item{order.items.length !== 1 ? "s" : ""} (
                        {order.items.map((it) => `${it.name} ×${it.quantity}`).join(", ")}) •{" "}
                        <span className="font-semibold text-zinc-700">
                            {order.paymentType || order.paymentMethod.toUpperCase()}
                        </span>
                    </p>

                    {tab !== "completed" && (
                        <button
                            type="button"
                            onClick={() => setShowMap((prev) => !prev)}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-app-border hover:border-app-green text-xs font-semibold text-app-green bg-app-cream/40 hover:bg-app-cream transition-colors cursor-pointer"
                        >
                            <MapIcon className="size-3.5" />
                            {showMap ? "Hide Route Map" : "View Order Map"}
                        </button>
                    )}
                </div>

                {/* Scoped Order Map: ONLY this specific seller + this specific customer (+ partner location) */}
                {tab !== "completed" && showMap && (
                    <div className="space-y-2 animate-fade-in">
                        <div className="flex flex-wrap items-center gap-4 text-[11px] text-zinc-600">
                            <span className="inline-flex items-center gap-1.5 font-medium">
                                <span className="size-2.5 rounded-full bg-green-800" />
                                Seller Pickup ({pickup.shopName})
                            </span>
                            <span className="inline-flex items-center gap-1.5 font-medium">
                                <span className="size-2.5 rounded-full bg-orange-600" />
                                Customer Dropoff (#{shortId})
                            </span>
                            {partnerCoords && (
                                <span className="inline-flex items-center gap-1.5 font-medium">
                                    <span className="size-2.5 rounded-full bg-teal-700" />
                                    Your Location
                                </span>
                            )}
                        </div>
                        <div className="h-64 sm:h-72 rounded-xl overflow-hidden border border-app-border relative z-0">
                            <MapContainer
                                center={sellerCoords}
                                zoom={13}
                                className="h-full w-full"
                            >
                                <TileLayer
                                    attribution="&copy; OpenStreetMap contributors"
                                    url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                                />
                                <MapBoundsHelper points={mapPoints} />

                                {/* This specific seller's pickup marker */}
                                <Marker position={sellerCoords} icon={sellerIcon}>
                                    <Popup>
                                        <div className="text-xs">
                                            <p className="font-bold text-green-800">
                                                Pickup: {pickup.shopName}
                                            </p>
                                            <p className="text-zinc-600">{pickup.address}</p>
                                        </div>
                                    </Popup>
                                </Marker>

                                {/* This specific order's customer marker */}
                                <Marker position={customerCoords} icon={custIcon}>
                                    <Popup>
                                        <div className="text-xs">
                                            <p className="font-bold text-orange-700">
                                                Dropoff: {user.name}
                                            </p>
                                            <p className="text-zinc-600">
                                                {order.shippingAddress.address},{" "}
                                                {order.shippingAddress.city}
                                            </p>
                                        </div>
                                    </Popup>
                                </Marker>

                                {/* Partner's own current location */}
                                {partnerCoords && (
                                    <Marker position={partnerCoords} icon={youIcon}>
                                        <Popup>
                                            <div className="text-xs font-semibold text-teal-800">
                                                Your Current Location
                                            </div>
                                        </Popup>
                                    </Marker>
                                )}

                                {/* Route: Partner -> Seller */}
                                {partnerCoords && (
                                    <Polyline
                                        positions={[partnerCoords, sellerCoords]}
                                        pathOptions={{
                                            color: "#0f766e",
                                            weight: 3,
                                            dashArray: "4 6",
                                        }}
                                    />
                                )}

                                {/* Route: Seller -> Customer */}
                                <Polyline
                                    positions={[sellerCoords, customerCoords]}
                                    pathOptions={{
                                        color: "#ea580c",
                                        weight: 3.5,
                                        dashArray: "6 6",
                                    }}
                                />
                            </MapContainer>
                        </div>
                    </div>
                )}
            </div>

            {/* Footer Actions */}
            {tab === "requests" && onAcceptOrder && onRejectOrder && (
                <div className="px-5 py-3.5 border-t border-app-border bg-orange-50/50 flex flex-wrap items-center justify-between gap-3">
                    <p className="text-xs text-zinc-600">
                        The seller assigned this delivery to you. Review the route map above and accept or reject.
                    </p>
                    <div className="flex items-center gap-2.5">
                        <button
                            type="button"
                            disabled={isAccepting || isRejecting}
                            onClick={() => onRejectOrder(order._id)}
                            className="px-4 py-2 text-xs sm:text-sm font-semibold bg-white hover:bg-red-50 text-red-700 border border-red-200 rounded-xl transition-colors flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                        >
                            {isRejecting ? (
                                <>
                                    <Loader2Icon className="size-4 animate-spin" />
                                    Rejecting...
                                </>
                            ) : (
                                <>
                                    <XCircleIcon className="size-4" />
                                    Reject Delivery
                                </>
                            )}
                        </button>
                        <button
                            type="button"
                            disabled={isAccepting || isRejecting}
                            onClick={() => onAcceptOrder(order._id)}
                            className="px-5 py-2 text-xs sm:text-sm font-semibold bg-app-green hover:bg-app-green-light text-white rounded-xl transition-colors flex items-center gap-2 cursor-pointer disabled:opacity-50"
                        >
                            {isAccepting ? (
                                <>
                                    <Loader2Icon className="size-4 animate-spin" />
                                    Accepting...
                                </>
                            ) : (
                                <>
                                    <CheckCircleIcon className="size-4" />
                                    Accept Delivery
                                </>
                            )}
                        </button>
                    </div>
                </div>
            )}

            {tab === "nearby" && onAcceptOrder && (
                <div className="px-5 py-3.5 border-t border-app-border bg-app-cream/30 flex flex-wrap items-center justify-between gap-3">
                    <p className="text-xs text-zinc-600">
                        Review pickup &amp; customer locations above, then accept to claim this delivery.
                    </p>
                    <button
                        type="button"
                        disabled={isAccepting}
                        onClick={() => onAcceptOrder(order._id)}
                        className="px-5 py-2 text-xs sm:text-sm font-semibold bg-app-green hover:bg-app-green-light text-white rounded-xl transition-colors flex items-center gap-2 cursor-pointer disabled:opacity-50"
                    >
                        {isAccepting ? (
                            <>
                                <Loader2Icon className="size-4 animate-spin" />
                                Accepting...
                            </>
                        ) : (
                            <>
                                <TruckIcon className="size-4" />
                                Accept Order
                            </>
                        )}
                    </button>
                </div>
            )}

            {tab === "active" && (
                <div className="px-5 py-3.5 border-t border-app-border flex flex-wrap items-center gap-2.5">
                    {order.status === "Out for Delivery" && (
                        <button
                            type="button"
                            onClick={() => setOtpModal(order._id)}
                            className="px-4 py-2 text-xs sm:text-sm font-semibold bg-app-green hover:bg-app-green-light text-white rounded-xl transition-colors flex items-center gap-1.5 cursor-pointer"
                        >
                            <CheckCircleIcon className="size-4" />
                            Mark Delivered (Verify OTP)
                        </button>
                    )}
                    {order.status !== "Delivered" && order.status !== "Cancelled" && (
                        <button
                            type="button"
                            onClick={() => setCancelModal(order._id)}
                            className="px-4 py-2 text-xs sm:text-sm font-semibold bg-red-50 text-red-700 border border-red-200 rounded-xl hover:bg-red-100 transition-colors flex items-center gap-1.5 cursor-pointer"
                        >
                            <XCircleIcon className="size-4" />
                            Cancel Delivery
                        </button>
                    )}
                </div>
            )}

            {tab === "completed" && (
                <div className="px-5 py-3 border-t border-app-border flex items-center justify-between">
                    <p className="text-xs text-zinc-500 flex items-center gap-1">
                        <ClockIcon className="size-3" />
                        {new Date(order.createdAt).toLocaleDateString("en-US", {
                            month: "short",
                            day: "numeric",
                            year: "numeric",
                        })}
                    </p>
                    <span className="text-xs font-medium text-zinc-500">
                        {order.isPaid ? "Paid" : "Unpaid"}
                    </span>
                </div>
            )}
        </div>
    );
}
