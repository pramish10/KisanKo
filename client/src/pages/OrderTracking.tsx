import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
    AlertTriangleIcon,
    ArrowLeftIcon,
    CheckIcon,
    ClockIcon,
    KeyRoundIcon,
    MapPinIcon,
    PackageIcon,
    PhoneIcon,
    RefreshCwIcon,
    RotateCcwIcon,
    TruckIcon,
    XCircleIcon,
    XIcon,
} from "lucide-react";
import toast from "react-hot-toast";
import { MapContainer, Marker, Polyline, Popup, TileLayer } from "react-leaflet";
import "leaflet/dist/leaflet.css";
import { useAppContext } from "../context/AppContext";
import { statusColors } from "../assets/assets";
import { triggerNotificationsRefresh } from "../utils/notifications";
import { customerMapIcon, riderMapIcon } from "../utils/mapIcons";
import MapBoundsHelper from "../components/MapBoundsHelper";
import Loading from "../components/Loading";

const CANCELLABLE_STATUSES = new Set(["Placed", "Confirmed", "Packed"]);

const CANCEL_REASONS = [
    "Changed my mind",
    "Ordered by mistake",
    "Delivery is taking too long",
    "Want to change delivery address",
    "Other",
];

const PROGRESS_STEPS = [
    { key: "Placed", label: "Order Placed", icon: ClockIcon },
    { key: "Packed", label: "Packed & Ready", icon: PackageIcon },
    { key: "Out for Delivery", label: "Out for Delivery", icon: TruckIcon },
    { key: "Delivered", label: "Delivered", icon: CheckIcon },
];

const OrderTracking = () => {
    const { id } = useParams<{ id: string }>();
    const {
        axios,
        currency,
        user,
        authLoading,
        navigate,
        orders,
        products,
        fetchUserOrders,
        setCartItems,
        setCartOpen,
    } = useAppContext();

    const [refreshing, setRefreshing] = useState(false);
    const [cancelModalOpen, setCancelModalOpen] = useState(false);
    const [selectedReason, setSelectedReason] = useState(CANCEL_REASONS[0]);
    const [customReason, setCustomReason] = useState("");
    const [cancelling, setCancelling] = useState(false);

    useEffect(() => {
        if (!authLoading && !user) {
            navigate("/login", { replace: true });
            return;
        }
        if (user && orders.length === 0) {
            fetchUserOrders();
        }
    }, [authLoading, user, navigate, orders.length, fetchUserOrders]);

    const currentOrderStatus = orders.find((o) => o._id === id)?.status;

    useEffect(() => {
        if (!user || currentOrderStatus !== "Out for Delivery") return;
        const interval = window.setInterval(() => {
            fetchUserOrders();
        }, 15000);
        return () => window.clearInterval(interval);
    }, [user, currentOrderStatus, fetchUserOrders]);

    if (authLoading) return <Loading />;
    if (!user) return null;

    const order = orders.find((o) => o._id === id);

    const handleRefreshStatus = async () => {
        setRefreshing(true);
        try {
            await fetchUserOrders();
            toast.success("Order status updated");
        } finally {
            setRefreshing(false);
        }
    };

    const handleReorder = () => {
        if (!order || !user) return;
        let addedCount = 0;
        const additions: Record<string, { qty: number; maxStock: number }> = {};

        for (const item of order.items) {
            const product = products.find((p) => p._id === item.product);
            if (product && product.stock !== 0) {
                additions[product._id] = {
                    qty: item.quantity,
                    maxStock: product.stock > 0 ? product.stock : 99,
                };
                addedCount += 1;
            }
        }

        if (addedCount === 0) {
            toast.error("Items from this order are currently unavailable");
            return;
        }

        setCartItems((prev) => {
            const next = { ...prev };
            for (const [productId, { qty, maxStock }] of Object.entries(additions)) {
                next[productId] = Math.min(maxStock, (next[productId] || 0) + qty);
            }
            return next;
        });

        setCartOpen(true);
        toast.success(
            addedCount === order.items.length
                ? "Items added to your cart"
                : `${addedCount} available item(s) added to your cart`
        );
    };

    const handleCancelOrder = async () => {
        if (!order) return;
        if (!CANCELLABLE_STATUSES.has(order.status)) {
            toast.error("Orders that are out for delivery cannot be cancelled");
            setCancelModalOpen(false);
            return;
        }
        const finalReason =
            selectedReason === "Other" ? customReason.trim() : selectedReason;

        setCancelling(true);
        try {
            const { data } = await axios.post("/api/order/cancel", {
                orderId: order._id,
                reason: finalReason,
            });
            if (data.success) {
                await fetchUserOrders();
                triggerNotificationsRefresh();
                toast.success(data.message || "Order cancelled successfully");
                setCancelModalOpen(false);
                setCustomReason("");
                setSelectedReason(CANCEL_REASONS[0]);
            } else {
                await fetchUserOrders();
                setCancelModalOpen(false);
                toast.error(data.message || "Failed to cancel order");
            }
        } catch (error) {
            const message = error instanceof Error ? error.message : "Something went wrong";
            toast.error(message);
        } finally {
            setCancelling(false);
        }
    };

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
    const cancelledEntry = historyMap.get("Cancelled");
    const currentStepIndex = PROGRESS_STEPS.findIndex((s) => s.key === order.status);

    const destCoords: [number, number] = [
        order.shippingAddress.lat,
        order.shippingAddress.lng,
    ];
    const isActiveDelivery = order.status !== "Delivered" && order.status !== "Cancelled";
    const isOutForDelivery = order.status === "Out for Delivery";
    const isRiderConfirmed =
        Boolean(order.deliveryPartner) && order.assignmentStatus !== "pending";
    const canCancelOrder = CANCELLABLE_STATUSES.has(order.status);
    const riderCoords: [number, number] | null =
        isOutForDelivery && isRiderConfirmed
            ? order.liveLocation?.lat && order.liveLocation?.lng
                ? [order.liveLocation.lat, order.liveLocation.lng]
                : order.deliveryPartner?.location?.lat && order.deliveryPartner?.location?.lng
                  ? [order.deliveryPartner.location.lat, order.deliveryPartner.location.lng]
                  : null
            : null;
    const canViewRiderLocation = isOutForDelivery && isRiderConfirmed && Boolean(riderCoords);

    const mapPoints: [number, number][] = [destCoords];
    if (canViewRiderLocation && riderCoords) mapPoints.push(riderCoords);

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
                    {/* Cancelled Banner */}
                    {order.status === "Cancelled" && (
                        <div className="bg-red-50 border border-red-200 text-red-800 rounded-xl p-5 flex items-start gap-3">
                            <XCircleIcon className="size-5 text-red-600 shrink-0 mt-0.5" />
                            <div>
                                <h2 className="text-sm font-bold text-red-900">Order Cancelled</h2>
                                <p className="text-xs text-red-700 mt-1">
                                    {cancelledEntry?.note || "This order has been cancelled."}
                                </p>
                                {cancelledEntry?.timestamp && (
                                    <p className="text-[11px] text-red-600/80 mt-1">
                                        {new Date(cancelledEntry.timestamp).toLocaleString("en-US", {
                                            month: "short",
                                            day: "numeric",
                                            year: "numeric",
                                            hour: "2-digit",
                                            minute: "2-digit",
                                        })}
                                    </p>
                                )}
                            </div>
                        </div>
                    )}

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

                    {/* Leaflet Live Tracking Map (Customer Destination + Rider Only after Out for Delivery) */}
                    <div className="bg-white rounded-xl border border-app-border overflow-hidden">
                        <div className="px-4 py-2.5 border-b border-app-border bg-app-cream/40 flex flex-wrap items-center justify-between gap-2 text-xs">
                            <div className="flex items-center gap-3 flex-wrap">
                                <span className="inline-flex items-center gap-1.5 font-medium text-zinc-700">
                                    <span className="size-2.5 rounded-full bg-orange-600" />
                                    Your Delivery Location
                                </span>
                                {canViewRiderLocation && (
                                    <span className="inline-flex items-center gap-1.5 font-medium text-teal-800">
                                        <span className="size-2.5 rounded-full bg-teal-600 animate-pulse" />
                                        Delivery Rider (Live)
                                    </span>
                                )}
                            </div>
                            {!isOutForDelivery && isActiveDelivery && (
                                <span className="text-[11px] text-app-text-light">
                                    Live rider location unlocks once marked Out for Delivery
                                </span>
                            )}
                            {isOutForDelivery && !canViewRiderLocation && (
                                <span className="text-[11px] text-amber-700 font-medium">
                                    Waiting for delivery partner confirmation
                                </span>
                            )}
                        </div>
                        <div className="h-72 sm:h-80 relative z-0">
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
                                <MapBoundsHelper points={mapPoints} />

                                <Marker
                                    position={destCoords}
                                    icon={customerMapIcon(order.shippingAddress.label || "Destination")}
                                >
                                    <Popup>
                                        <strong>{order.shippingAddress.label}</strong>
                                        <br />
                                        {order.shippingAddress.address}, {order.shippingAddress.city}
                                    </Popup>
                                </Marker>

                                {canViewRiderLocation && order.deliveryPartner && riderCoords && (
                                    <>
                                        <Marker
                                            position={riderCoords}
                                            icon={riderMapIcon(order.deliveryPartner.name, true)}
                                        >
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
                    {order.deliveryPartner && isRiderConfirmed && (isOutForDelivery || order.status === "Delivered") ? (
                        <div className="bg-white rounded-xl border border-app-border p-4 flex items-center justify-between gap-4">
                            <div className="flex items-center gap-3">
                                <div className="size-10 rounded-lg bg-app-green text-white font-bold text-sm flex-center">
                                    {order.deliveryPartner.name.charAt(0).toUpperCase()}
                                </div>
                                <div>
                                    <p className="text-sm font-bold text-app-green">
                                        {order.deliveryPartner.name}
                                    </p>
                                    <p className="text-xs text-app-text-light capitalize">
                                        • {order.deliveryPartner.vehicleType || "Bike"} Delivery Partner
                                    </p>
                                </div>
                            </div>
                            {order.deliveryPartner.phone && (
                                <a
                                    href={`tel:${order.deliveryPartner.phone}`}
                                    aria-label="Call delivery partner"
                                    className="size-9 rounded-lg bg-app-cream hover:bg-app-green hover:text-white text-app-green flex-center transition-colors"
                                >
                                    <PhoneIcon className="size-4" />
                                </a>
                            )}
                        </div>
                    ) : isOutForDelivery ? (
                        <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 flex items-center gap-3">
                            <div className="size-9 rounded-lg bg-amber-100 text-amber-700 flex-center shrink-0">
                                <TruckIcon className="size-4 animate-pulse" />
                            </div>
                            <div>
                                <p className="text-sm font-bold text-amber-900">
                                    {order.assignmentStatus === "pending"
                                        ? "Waiting for Delivery Partner Confirmation"
                                        : "Finding Delivery Partner"}
                                </p>
                                <p className="text-xs text-amber-800/80 mt-0.5">
                                    {order.assignmentStatus === "pending"
                                        ? "A delivery partner has been requested. Live rider tracking will appear here as soon as they accept."
                                        : "Your order is marked for delivery. Live rider tracking will appear as soon as a rider accepts."}
                                </p>
                            </div>
                        </div>
                    ) : null}
                </div>

                {/* Right Column: Order Actions, Delivery Address & Items Summary */}
                <div className="space-y-6">
                    {/* Order Actions */}
                    <div className="bg-white rounded-xl border border-app-border p-5">
                        <h2 className="text-sm font-bold text-app-green mb-3">Order Options</h2>
                        <div className="space-y-2.5">
                            <button
                                type="button"
                                onClick={handleRefreshStatus}
                                disabled={refreshing}
                                className="w-full py-2.5 px-4 rounded-lg border border-app-border text-app-text hover:border-app-green hover:text-app-green text-xs font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:opacity-60"
                            >
                                <RefreshCwIcon
                                    className={`size-3.5 ${refreshing ? "animate-spin" : ""}`}
                                />
                                {refreshing ? "Refreshing..." : "Refresh Status"}
                            </button>

                            <button
                                type="button"
                                onClick={handleReorder}
                                className="w-full py-2.5 px-4 rounded-lg bg-app-green hover:bg-app-green-light text-white text-xs font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer"
                            >
                                <RotateCcwIcon className="size-3.5" />
                                Reorder Items
                            </button>

                            {canCancelOrder ? (
                                <button
                                    type="button"
                                    onClick={() => setCancelModalOpen(true)}
                                    className="w-full py-2.5 px-4 rounded-lg bg-red-50 hover:bg-red-100 border border-red-200 text-red-600 text-xs font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer"
                                >
                                    <XCircleIcon className="size-3.5" />
                                    Cancel Order
                                </button>
                            ) : order.status === "Out for Delivery" ? (
                                <p className="text-[11px] text-app-text-light text-center pt-1">
                                    Orders cannot be cancelled once out for delivery.
                                </p>
                            ) : null}
                        </div>
                    </div>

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

            {/* Cancel Order Modal */}
            {cancelModalOpen && canCancelOrder && (
                <>
                    <div
                        className="fixed inset-0 bg-black/40 backdrop-blur-xs z-50"
                        onClick={() => !cancelling && setCancelModalOpen(false)}
                    />
                    <div className="fixed inset-0 z-50 flex-center p-4">
                        <div className="bg-white rounded-2xl p-6 w-full max-w-md border border-app-border shadow-xl animate-fade-in">
                            <div className="flex items-start justify-between gap-3 mb-4">
                                <div className="flex items-center gap-2.5">
                                    <div className="size-9 rounded-lg bg-red-50 text-red-600 flex-center shrink-0">
                                        <AlertTriangleIcon className="size-5" />
                                    </div>
                                    <div>
                                        <h3 className="text-base font-bold text-app-text">
                                            Cancel Order
                                        </h3>
                                        <p className="text-xs text-app-text-light">
                                            Order #{order._id.slice(-8).toUpperCase()}
                                        </p>
                                    </div>
                                </div>
                                <button
                                    type="button"
                                    disabled={cancelling}
                                    onClick={() => setCancelModalOpen(false)}
                                    aria-label="Close modal"
                                    className="p-1 text-app-text-light hover:text-app-text cursor-pointer"
                                >
                                    <XIcon className="size-4" />
                                </button>
                            </div>

                            <p className="text-xs text-app-text-light mb-3">
                                Please tell us why you&apos;d like to cancel this order:
                            </p>

                            <div className="space-y-2 mb-4">
                                {CANCEL_REASONS.map((reason) => (
                                    <label
                                        key={reason}
                                        className={`flex items-center gap-2.5 p-2.5 rounded-lg border text-xs cursor-pointer transition-colors ${
                                            selectedReason === reason
                                                ? "border-app-green bg-app-green/5 text-app-green font-medium"
                                                : "border-app-border text-app-text hover:bg-app-cream/60"
                                        }`}
                                    >
                                        <input
                                            type="radio"
                                            name="cancelReason"
                                            value={reason}
                                            checked={selectedReason === reason}
                                            onChange={() => setSelectedReason(reason)}
                                            className="accent-app-green"
                                        />
                                        <span>{reason}</span>
                                    </label>
                                ))}
                            </div>

                            {selectedReason === "Other" && (
                                <textarea
                                    rows={3}
                                    value={customReason}
                                    onChange={(e) => setCustomReason(e.target.value)}
                                    placeholder="Write your reason (optional)..."
                                    className="w-full px-3 py-2 rounded-lg border border-app-border focus:border-app-green outline-none text-xs mb-4 resize-none"
                                />
                            )}

                            <div className="flex items-center gap-2.5 pt-1">
                                <button
                                    type="button"
                                    disabled={cancelling}
                                    onClick={() => setCancelModalOpen(false)}
                                    className="flex-1 py-2.5 rounded-lg border border-app-border text-xs font-semibold text-app-text hover:bg-app-cream transition-colors cursor-pointer disabled:opacity-60"
                                >
                                    Keep Order
                                </button>
                                <button
                                    type="button"
                                    disabled={cancelling}
                                    onClick={handleCancelOrder}
                                    className="flex-1 py-2.5 rounded-lg bg-red-600 hover:bg-red-700 text-white text-xs font-semibold transition-colors cursor-pointer disabled:opacity-60"
                                >
                                    {cancelling ? "Cancelling..." : "Confirm Cancel"}
                                </button>
                            </div>
                        </div>
                    </div>
                </>
            )}
        </div>
    );
};

export default OrderTracking;
