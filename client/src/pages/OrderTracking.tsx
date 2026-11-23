import { Link, useParams } from "react-router-dom";
import {
    ArrowLeftIcon,
    CheckIcon,
    ClockIcon,
    KeyRoundIcon,
    MapPinIcon,
    PackageIcon,
    PhoneIcon,
    TruckIcon,
    UserCheckIcon,
} from "lucide-react";
import { MapContainer, Marker, Polyline, Popup, TileLayer } from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { useAppContext } from "../context/AppContext";
import { iconsForLeafpad, statusColors } from "../assets/assets";

const PROGRESS_STEPS = [
    { key: "Placed", label: "Placed", icon: ClockIcon },
    { key: "Confirmed", label: "Confirmed", icon: CheckIcon },
    { key: "Assigned", label: "Assigned", icon: UserCheckIcon },
    { key: "Packed", label: "Packed", icon: PackageIcon },
    { key: "Out for Delivery", label: "Out for Delivery", icon: TruckIcon },
    { key: "Delivered", label: "Delivered", icon: CheckIcon },
];

const destinationIcon = L.icon({
    iconUrl: iconsForLeafpad.destination,
    iconSize: [32, 32],
    iconAnchor: [16, 32],
});

const truckIcon = L.icon({
    iconUrl: iconsForLeafpad.truck,
    iconSize: [34, 34],
    iconAnchor: [17, 17],
});

const OrderTracking = () => {
    const { id } = useParams<{ id: string }>();
    const { currency, orders } = useAppContext();

    const order = orders.find((o) => o._id === id);

    if (!order) {
        return (
            <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-16 text-center">
                <h1 className="text-2xl font-bold text-app-green mb-2">Order Not Found</h1>
                <p className="text-sm text-app-text-light mb-6">
                    We couldn&apos;t locate this order in your history.
                </p>
                <Link
                    to="/orders"
                    className="inline-block px-5 py-2.5 rounded-lg bg-app-green text-white text-sm font-medium"
                >
                    Back to Orders
                </Link>
            </div>
        );
    }

    const badgeClass = statusColors[order.status] || "bg-gray-100 text-gray-700";
    const placedDate = new Date(order.createdAt).toLocaleDateString("en-US", {
        month: "long",
        day: "numeric",
        year: "numeric",
    });

    const historyMap = new Map(order.statusHistory.map((h) => [h.status, h]));
    const currentStepIndex = PROGRESS_STEPS.findIndex((s) => s.key === order.status);

    const destCoords: [number, number] = [
        order.shippingAddress.lat,
        order.shippingAddress.lng,
    ];
    const isActiveDelivery = order.status !== "Delivered" && order.status !== "Cancelled";
    const riderCoords: [number, number] = [
        order.shippingAddress.lat + 0.008,
        order.shippingAddress.lng - 0.009,
    ];

    return (
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 pb-16 animate-fade-in">
            {/* Back Link */}
            <Link
                to="/orders"
                className="inline-flex items-center gap-1.5 text-xs font-medium text-app-text-light hover:text-app-green mb-4"
            >
                <ArrowLeftIcon className="size-3.5" />
                Back to Orders
            </Link>

            {/* Header Row */}
            <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
                <div>
                    <h1 className="text-2xl sm:text-3xl font-bold text-app-green">
                        Order #{order._id.slice(-8).toUpperCase()}
                    </h1>
                    <p className="text-xs text-app-text-light mt-1">Placed on {placedDate}</p>
                </div>

                <span className={`px-3.5 py-1.5 rounded-full text-xs font-semibold ${badgeClass}`}>
                    {order.status}
                </span>
            </div>

            {/* 2-Column Tracking Layout */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
                {/* Left 2 Columns */}
                <div className="lg:col-span-2 space-y-6">
                    {/* Delivery OTP Card */}
                    {order.deliveryOtp && isActiveDelivery && (
                        <div className="bg-app-green text-white rounded-xl p-5 sm:p-6">
                            <div className="flex items-center gap-3 mb-4">
                                <div className="size-9 rounded-lg bg-white/10 flex-center">
                                    <KeyRoundIcon className="size-4.5 text-app-orange" />
                                </div>
                                <div>
                                    <h2 className="text-sm font-bold">Delivery OTP</h2>
                                    <p className="text-xs text-white/75">
                                        Share this with your delivery partner
                                    </p>
                                </div>
                            </div>
                            <div className="flex items-center gap-2.5 flex-wrap">
                                {order.deliveryOtp.split("").map((digit, idx) => (
                                    <span
                                        key={idx}
                                        className="size-11 rounded-lg bg-white/15 border border-white/15 flex-center text-lg font-bold font-mono"
                                    >
                                        {digit}
                                    </span>
                                ))}
                            </div>
                        </div>
                    )}

                    {/* Leaflet Live Tracking Map */}
                    <div className="bg-white rounded-xl border border-app-border overflow-hidden h-72 sm:h-80 relative z-0">
                        <MapContainer
                            center={destCoords}
                            zoom={14}
                            scrollWheelZoom={false}
                            className="h-full w-full"
                        >
                            <TileLayer
                                attribution="&copy; OpenStreetMap contributors"
                                url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                            />
                            <Marker position={destCoords} icon={destinationIcon}>
                                <Popup>
                                    <strong>{order.shippingAddress.label}</strong>
                                    <br />
                                    {order.shippingAddress.address}, {order.shippingAddress.city}
                                </Popup>
                            </Marker>

                            {isActiveDelivery && order.deliveryPartner && (
                                <>
                                    <Marker position={riderCoords} icon={truckIcon}>
                                        <Popup>
                                            <strong>{order.deliveryPartner.name}</strong>
                                            <br />
                                            Delivery Partner · On the way
                                        </Popup>
                                    </Marker>
                                    <Polyline
                                        positions={[riderCoords, destCoords]}
                                        pathOptions={{
                                            color: "#f97316",
                                            weight: 3,
                                            dashArray: "6 6",
                                        }}
                                    />
                                </>
                            )}
                        </MapContainer>
                    </div>

                    {/* Delivery Progress Timeline */}
                    <div className="bg-white rounded-xl border border-app-border p-6">
                        <h2 className="text-base font-bold text-app-green mb-6">
                            Delivery Progress
                        </h2>

                        <div className="relative space-y-6">
                            {PROGRESS_STEPS.map((step, index) => {
                                const Icon = step.icon;
                                const entry = historyMap.get(step.key);
                                const isCompleted =
                                    Boolean(entry) ||
                                    (currentStepIndex >= 0 && index <= currentStepIndex);

                                return (
                                    <div key={step.key} className="relative flex items-start gap-4">
                                        {index < PROGRESS_STEPS.length - 1 && (
                                            <span
                                                className={`absolute left-4 top-8 w-0.5 h-8 ${
                                                    isCompleted
                                                        ? "bg-app-green"
                                                        : "bg-app-border"
                                                }`}
                                            />
                                        )}

                                        <div
                                            className={`size-8 rounded-lg flex-center shrink-0 relative z-10 ${
                                                isCompleted
                                                    ? "bg-app-green text-white"
                                                    : "bg-app-cream text-app-text-light border border-app-border"
                                            }`}
                                        >
                                            <Icon className="size-4" />
                                        </div>

                                        <div className="pt-0.5">
                                            <p
                                                className={`text-sm font-semibold ${
                                                    isCompleted
                                                        ? "text-app-green"
                                                        : "text-app-text-light"
                                                }`}
                                            >
                                                {step.label}
                                            </p>
                                            {entry && (
                                                <p className="text-xs text-app-text-light mt-0.5">
                                                    {new Date(entry.timestamp).toLocaleString(
                                                        "en-US",
                                                        {
                                                            month: "short",
                                                            day: "numeric",
                                                            hour: "2-digit",
                                                            minute: "2-digit",
                                                        }
                                                    )}
                                                </p>
                                            )}
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    </div>

                    {/* Delivery Partner Card */}
                    {order.deliveryPartner && (
                        <div className="bg-white rounded-xl border border-app-border p-4 flex items-center justify-between gap-4">
                            <div className="flex items-center gap-3">
                                <div className="size-10 rounded-lg bg-app-green text-white font-bold text-sm flex-center">
                                    {order.deliveryPartner.name.charAt(0).toUpperCase()}
                                </div>
                                <div>
                                    <p className="text-sm font-bold text-app-green">
                                        {order.deliveryPartner.name}
                                    </p>
                                    <p className="text-xs text-app-text-light">
                                        • Delivery Partner
                                    </p>
                                </div>
                            </div>
                            <a
                                href={`tel:${order.deliveryPartner.phone}`}
                                aria-label="Call delivery partner"
                                className="size-9 rounded-lg bg-app-cream hover:bg-app-green hover:text-white text-app-green flex-center transition-colors"
                            >
                                <PhoneIcon className="size-4" />
                            </a>
                        </div>
                    )}
                </div>

                {/* Right Column: Delivery Address & Items Summary */}
                <div className="space-y-6">
                    {/* Delivery Address */}
                    <div className="bg-white rounded-xl border border-app-border p-5">
                        <h2 className="text-sm font-bold text-app-green flex items-center gap-2 mb-3">
                            <MapPinIcon className="size-4 text-app-orange" />
                            Delivery Address
                        </h2>
                        <div className="text-xs text-app-text-light space-y-1 leading-relaxed">
                            <p className="font-semibold text-app-text">
                                {order.shippingAddress.label}
                            </p>
                            <p>{order.shippingAddress.address}</p>
                            <p>
                                {order.shippingAddress.city}, {order.shippingAddress.state}{" "}
                                {order.shippingAddress.zip}
                            </p>
                        </div>
                    </div>

                    {/* Items Summary */}
                    <div className="bg-white rounded-xl border border-app-border p-5">
                        <h2 className="text-sm font-bold text-app-green mb-4">
                            Items ({order.items.length})
                        </h2>

                        <div className="space-y-3 pb-4 border-b border-app-border">
                            {order.items.map((item) => (
                                <div
                                    key={`${order._id}-${item.product}`}
                                    className="flex items-center justify-between gap-3"
                                >
                                    <div className="flex items-center gap-2.5 min-w-0">
                                        <div className="size-10 rounded-lg bg-app-cream p-1 flex-center shrink-0">
                                            <img
                                                src={item.image}
                                                alt={item.name}
                                                className="max-h-full max-w-full object-contain"
                                            />
                                        </div>
                                        <div className="min-w-0">
                                            <p className="text-xs font-semibold text-app-text truncate">
                                                {item.name}
                                            </p>
                                            <p className="text-[11px] text-app-text-light">
                                                x{item.quantity}
                                            </p>
                                        </div>
                                    </div>
                                    <span className="text-xs font-bold text-app-green shrink-0">
                                        {currency}
                                        {(item.price * item.quantity).toFixed(2)}
                                    </span>
                                </div>
                            ))}
                        </div>

                        <div className="space-y-2 pt-4 text-xs">
                            <div className="flex items-center justify-between text-app-text-light">
                                <span>Subtotal</span>
                                <span className="font-medium text-app-text">
                                    {currency}
                                    {order.subtotal.toFixed(2)}
                                </span>
                            </div>
                            <div className="flex items-center justify-between text-app-text-light">
                                <span>Delivery</span>
                                <span className="font-medium text-app-success">
                                    {order.deliveryFee === 0
                                        ? "Free"
                                        : `${currency}${order.deliveryFee.toFixed(2)}`}
                                </span>
                            </div>
                            <div className="flex items-center justify-between text-app-text-light">
                                <span>Tax</span>
                                <span className="font-medium text-app-text">
                                    {currency}
                                    {order.tax.toFixed(2)}
                                </span>
                            </div>
                            <div className="pt-3 border-t border-app-border flex items-center justify-between text-sm">
                                <span className="font-bold text-app-green">Total</span>
                                <span className="font-bold text-app-green">
                                    {currency}
                                    {order.total.toFixed(2)}
                                </span>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default OrderTracking;
