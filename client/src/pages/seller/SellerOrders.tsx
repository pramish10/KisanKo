import { useState, useEffect, useCallback } from "react";
import {
    CheckIcon,
    Loader2Icon,
    MapPinIcon,
    RadioIcon,
    RefreshCwIcon,
    SaveIcon,
    TruckIcon,
    UserCheckIcon,
    XCircleIcon,
} from "lucide-react";
import toast from "react-hot-toast";
import type { Order } from "../../types";
import Loading from "../../components/Loading";
import DispatchDeliveryModal from "../../components/seller/DispatchDeliveryModal";
import {
    normalizeBackendOrder,
    useAppContext,
    type RawBackendOrder,
} from "../../context/AppContext";
import { triggerNotificationsRefresh } from "../../utils/notifications";

const statusBadgeStyles: Record<string, string> = {
    Packed: "bg-cyan-100 text-cyan-800 border-cyan-200",
    "Out for Delivery": "bg-purple-100 text-purple-800 border-purple-200",
    Delivered: "bg-green-100 text-green-800 border-green-200",
    Cancelled: "bg-red-100 text-red-800 border-red-200",
};

export default function SellerOrders() {
    const { currency, axios } = useAppContext();

    const [orders, setOrders] = useState<Order[]>([]);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);

    // Per-order draft selection in the status dropdown ("": "---", "Packed", "Out for Delivery", "Cancelled")
    const [draftStatus, setDraftStatus] = useState<Record<string, string>>({});
    const [savingId, setSavingId] = useState<string | null>(null);

    // Out for Delivery dispatch modal state
    const [dispatchOrder, setDispatchOrder] = useState<Order | null>(null);

    const fetchOrders = useCallback(
        async (showRefreshSpinner = false) => {
            if (showRefreshSpinner) setRefreshing(true);
            try {
                const { data } = await axios.get("/api/order/seller");
                if (data.success) {
                    setOrders((data.orders || []).map(normalizeBackendOrder));
                } else {
                    toast.error(data.message);
                }
            } catch (error) {
                const message = error instanceof Error ? error.message : "Something went wrong";
                toast.error(message);
            } finally {
                setLoading(false);
                setRefreshing(false);
            }
        },
        [axios]
    );

    useEffect(() => {
        let active = true;
        const load = async () => {
            try {
                const { data } = await axios.get("/api/order/seller");
                if (!active) return;
                if (data.success) {
                    setOrders((data.orders || []).map(normalizeBackendOrder));
                } else {
                    toast.error(data.message);
                }
            } catch (error) {
                if (!active) return;
                const message = error instanceof Error ? error.message : "Something went wrong";
                toast.error(message);
            } finally {
                if (active) setLoading(false);
            }
        };
        load();
        return () => {
            active = false;
        };
    }, [axios]);

    const replaceOrder = (rawOrder: RawBackendOrder | Order) => {
        const normalized =
            "shippingAddress" in rawOrder
                ? rawOrder
                : normalizeBackendOrder(rawOrder as RawBackendOrder);
        setOrders((prev) => prev.map((o) => (o._id === normalized._id ? normalized : o)));
        setDraftStatus((prev) => {
            const next = { ...prev };
            delete next[normalized._id];
            return next;
        });
    };

    const handleSaveStatus = async (order: Order) => {
        const chosen = draftStatus[order._id] || "";
        if (!chosen) {
            toast.error("Please select an action first");
            return;
        }

        // If seller chooses "Out for Delivery", open the Manual / Automatic dispatch modal
        if (chosen === "Out for Delivery") {
            setDispatchOrder(order);
            return;
        }

        setSavingId(order._id);
        try {
            const { data } = await axios.put("/api/order/status", {
                orderId: order._id,
                status: chosen,
            });
            if (data.success) {
                if (data.order) {
                    replaceOrder(data.order);
                } else {
                    setOrders((prev) =>
                        prev.map((o) => (o._id === order._id ? { ...o, status: chosen } : o))
                    );
                    setDraftStatus((prev) => {
                        const next = { ...prev };
                        delete next[order._id];
                        return next;
                    });
                }
                triggerNotificationsRefresh();
                toast.success(data.message || `Order status updated to ${chosen}`);
            } else {
                toast.error(data.message || "Failed to update order status");
            }
        } catch (error) {
            const message = error instanceof Error ? error.message : "Something went wrong";
            toast.error(message);
        } finally {
            setSavingId(null);
        }
    };

    const handleCancelActiveOrder = async (order: Order) => {
        setSavingId(order._id);
        try {
            const { data } = await axios.put("/api/order/status", {
                orderId: order._id,
                status: "Cancelled",
            });
            if (data.success) {
                if (data.order) {
                    replaceOrder(data.order);
                } else {
                    setOrders((prev) =>
                        prev.map((o) => (o._id === order._id ? { ...o, status: "Cancelled" } : o))
                    );
                }
                triggerNotificationsRefresh();
                toast.success(data.message || "Order cancelled and customer notified");
            } else {
                toast.error(data.message || "Failed to cancel order");
            }
        } catch (error) {
            const message = error instanceof Error ? error.message : "Something went wrong";
            toast.error(message);
        } finally {
            setSavingId(null);
        }
    };

    if (loading) return <Loading />;

    return (
        <>
            <div className="bg-white rounded-2xl shadow-sm border border-app-border overflow-hidden">
                <div className="px-6 py-5 border-b border-app-border flex flex-wrap items-center justify-between gap-3">
                    <div>
                        <h2 className="text-xl font-semibold text-zinc-900">Orders</h2>
                        <p className="text-xs text-zinc-500 mt-0.5">
                            Pack incoming orders, notify customers, and dispatch manually or automatically to nearby delivery partners.
                        </p>
                    </div>
                    <button
                        type="button"
                        onClick={() => fetchOrders(true)}
                        disabled={refreshing}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-app-border text-xs font-semibold text-zinc-700 hover:border-app-green hover:text-app-green transition-colors cursor-pointer disabled:opacity-60"
                    >
                        <RefreshCwIcon
                            className={`size-3.5 ${refreshing ? "animate-spin" : ""}`}
                        />
                        {refreshing ? "Refreshing..." : "Refresh"}
                    </button>
                </div>

                <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm">
                        <thead className="bg-app-cream/50 text-zinc-500 uppercase text-xs font-semibold whitespace-nowrap">
                            <tr>
                                <th className="px-6 py-4">Order Details</th>
                                <th className="px-6 py-4">Customer &amp; Address</th>
                                <th className="px-6 py-4">Total</th>
                                <th className="px-6 py-4">Status &amp; Action</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-app-border">
                            {orders.length === 0 ? (
                                <tr>
                                    <td
                                        colSpan={4}
                                        className="px-6 py-10 text-center text-zinc-500"
                                    >
                                        No orders found.
                                    </td>
                                </tr>
                            ) : (
                                orders.map((order) => {
                                    const customer =
                                        typeof order.user === "object" && order.user !== null
                                            ? order.user
                                            : null;
                                    const isNewOrder =
                                        order.status === "Placed" || order.status === "Confirmed";
                                    const isPacked = order.status === "Packed";
                                    const isOutForDelivery = order.status === "Out for Delivery";
                                    const isSaving = savingId === order._id;
                                    const selectedValue = draftStatus[order._id] || "";

                                    return (
                                        <tr
                                            key={order._id}
                                            className="hover:bg-zinc-50/50 transition-colors align-top"
                                        >
                                            {/* Order Details */}
                                            <td className="px-6 py-4 whitespace-nowrap">
                                                <p className="font-semibold text-zinc-900">
                                                    #{order._id.slice(-6).toUpperCase()}
                                                </p>
                                                <p className="text-xs text-zinc-600 max-w-xs truncate">
                                                    {order.items
                                                        .map((it) => `${it.name} × ${it.quantity}`)
                                                        .join(", ")}
                                                </p>
                                                <p className="text-[11px] text-zinc-400 mt-0.5">
                                                    {new Date(order.createdAt).toLocaleString()} ·{" "}
                                                    {order.paymentType || "COD"} (
                                                    {order.isPaid ? "Paid" : "Pending"})
                                                </p>
                                            </td>

                                            {/* Customer */}
                                            <td className="px-6 py-4">
                                                <p className="font-medium text-zinc-900">
                                                    {customer?.name || "Customer"}
                                                </p>
                                                {customer?.email && (
                                                    <p className="text-xs text-zinc-500">
                                                        {customer.email}
                                                    </p>
                                                )}
                                                <p className="text-[11px] text-zinc-500 flex items-center gap-1 mt-1 max-w-xs truncate">
                                                    <MapPinIcon className="size-3 text-app-orange shrink-0" />
                                                    <span>
                                                        {order.shippingAddress.address},{" "}
                                                        {order.shippingAddress.city}
                                                    </span>
                                                </p>
                                            </td>

                                            {/* Total */}
                                            <td className="px-6 py-4 font-semibold text-zinc-900 whitespace-nowrap">
                                                {currency}
                                                {order.total.toFixed(2)}
                                            </td>

                                            {/* Status & Action */}
                                            <td className="px-6 py-4 min-w-[270px]">
                                                {/* Stage 1: Newly Placed -> "---" with [Packed, Cancel] + Save */}
                                                {isNewOrder && (
                                                    <div className="space-y-1.5">
                                                        <div className="flex items-center gap-2">
                                                            <select
                                                                aria-label={`Select status for order ${order._id.slice(-6)}`}
                                                                value={selectedValue}
                                                                onChange={(e) =>
                                                                    setDraftStatus((prev) => ({
                                                                        ...prev,
                                                                        [order._id]: e.target.value,
                                                                    }))
                                                                }
                                                                disabled={isSaving}
                                                                className="px-3 py-1.5 rounded-lg text-xs font-semibold border border-app-border bg-white text-zinc-800 outline-none focus:border-app-green cursor-pointer min-w-[140px]"
                                                            >
                                                                <option value="">---</option>
                                                                <option value="Packed">Packed</option>
                                                                <option value="Cancelled">
                                                                    Cancel
                                                                </option>
                                                            </select>

                                                            <button
                                                                type="button"
                                                                disabled={!selectedValue || isSaving}
                                                                onClick={() =>
                                                                    handleSaveStatus(order)
                                                                }
                                                                className={`px-3 py-1.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed ${
                                                                    selectedValue === "Cancelled"
                                                                        ? "bg-red-600 hover:bg-red-700 text-white"
                                                                        : "bg-app-green hover:bg-app-green-light text-white"
                                                                }`}
                                                            >
                                                                {isSaving ? (
                                                                    <Loader2Icon className="size-3.5 animate-spin" />
                                                                ) : (
                                                                    <SaveIcon className="size-3.5" />
                                                                )}
                                                                Save
                                                            </button>
                                                        </div>
                                                        <p className="text-[11px] text-zinc-400">
                                                            New order received — mark Packed or Cancel
                                                        </p>
                                                    </div>
                                                )}

                                                {/* Stage 2: Packed -> Current badge + [Out for Delivery, Cancel] + Save */}
                                                {isPacked && (
                                                    <div className="space-y-2">
                                                        <div className="flex items-center gap-2">
                                                            <span
                                                                className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${statusBadgeStyles.Packed}`}
                                                            >
                                                                Packed
                                                            </span>
                                                            <span className="text-[11px] text-zinc-400">
                                                                Customer notified
                                                            </span>
                                                        </div>
                                                        <div className="flex items-center gap-2">
                                                            <select
                                                                aria-label={`Next action for packed order ${order._id.slice(-6)}`}
                                                                value={selectedValue}
                                                                onChange={(e) =>
                                                                    setDraftStatus((prev) => ({
                                                                        ...prev,
                                                                        [order._id]: e.target.value,
                                                                    }))
                                                                }
                                                                disabled={isSaving}
                                                                className="px-3 py-1.5 rounded-lg text-xs font-semibold border border-app-border bg-white text-zinc-800 outline-none focus:border-app-green cursor-pointer min-w-[155px]"
                                                            >
                                                                <option value="">---</option>
                                                                <option value="Out for Delivery">
                                                                    Out for Delivery
                                                                </option>
                                                                <option value="Cancelled">
                                                                    Cancel
                                                                </option>
                                                            </select>

                                                            <button
                                                                type="button"
                                                                disabled={!selectedValue || isSaving}
                                                                onClick={() =>
                                                                    handleSaveStatus(order)
                                                                }
                                                                className={`px-3 py-1.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed ${
                                                                    selectedValue === "Cancelled"
                                                                        ? "bg-red-600 hover:bg-red-700 text-white"
                                                                        : "bg-app-green hover:bg-app-green-light text-white"
                                                                }`}
                                                            >
                                                                {isSaving ? (
                                                                    <Loader2Icon className="size-3.5 animate-spin" />
                                                                ) : selectedValue ===
                                                                  "Out for Delivery" ? (
                                                                    <TruckIcon className="size-3.5" />
                                                                ) : (
                                                                    <SaveIcon className="size-3.5" />
                                                                )}
                                                                Save
                                                            </button>
                                                        </div>
                                                    </div>
                                                )}

                                                {/* Stage 3: Out for Delivery */}
                                                {isOutForDelivery && (
                                                    <div className="space-y-2">
                                                        <div className="flex items-center gap-2 flex-wrap">
                                                            <span
                                                                className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${statusBadgeStyles["Out for Delivery"]}`}
                                                            >
                                                                Out for Delivery
                                                            </span>
                                                            {order.deliveryMode && (
                                                                <span className="px-2 py-0.5 rounded-full bg-zinc-100 text-zinc-600 text-[10px] font-semibold uppercase tracking-wide">
                                                                    {order.deliveryMode === "manual"
                                                                        ? "Manual"
                                                                        : "Auto Nearby"}
                                                                </span>
                                                            )}
                                                        </div>

                                                        {order.deliveryPartner &&
                                                        order.assignmentStatus === "pending" ? (
                                                            <div className="space-y-1.5">
                                                                <p className="text-[11px] text-amber-700 font-semibold flex items-center gap-1">
                                                                    <RadioIcon className="size-3 animate-pulse shrink-0" />
                                                                    Awaiting acceptance from{" "}
                                                                    {order.deliveryPartner.name}
                                                                </p>
                                                                <div className="flex items-center gap-2">
                                                                    <button
                                                                        type="button"
                                                                        onClick={() =>
                                                                            setDispatchOrder(order)
                                                                        }
                                                                        className="px-2.5 py-1 rounded-lg border border-app-green/40 bg-app-green/5 text-app-green hover:bg-app-green hover:text-white text-[11px] font-semibold transition-colors cursor-pointer"
                                                                    >
                                                                        Reassign Partner
                                                                    </button>
                                                                    <button
                                                                        type="button"
                                                                        disabled={isSaving}
                                                                        onClick={() =>
                                                                            handleCancelActiveOrder(
                                                                                order
                                                                            )
                                                                        }
                                                                        className="px-2.5 py-1 rounded-lg border border-red-200 bg-red-50 text-red-700 hover:bg-red-100 text-[11px] font-semibold transition-colors cursor-pointer disabled:opacity-50"
                                                                    >
                                                                        Cancel
                                                                    </button>
                                                                </div>
                                                            </div>
                                                        ) : order.deliveryPartner ? (
                                                            <div className="text-xs text-zinc-700 flex items-center gap-1.5 flex-wrap">
                                                                <UserCheckIcon className="size-3.5 text-app-green shrink-0" />
                                                                <span className="font-medium">
                                                                    {order.deliveryPartner.name}
                                                                </span>
                                                                <span className="text-zinc-400 capitalize">
                                                                    (
                                                                    {
                                                                        order.deliveryPartner
                                                                            .vehicleType
                                                                    }
                                                                    )
                                                                </span>
                                                                <span className="px-1.5 py-0.5 rounded-full bg-green-100 text-green-700 text-[10px] font-semibold">
                                                                    Accepted
                                                                </span>
                                                            </div>
                                                        ) : order.assignmentStatus === "rejected" ? (
                                                            <div className="space-y-1.5">
                                                                <p className="text-[11px] text-red-600 font-semibold flex items-center gap-1">
                                                                    <XCircleIcon className="size-3 shrink-0" />
                                                                    Rejected by rider — assign another partner
                                                                </p>
                                                                <div className="flex items-center gap-2">
                                                                    <button
                                                                        type="button"
                                                                        onClick={() =>
                                                                            setDispatchOrder(order)
                                                                        }
                                                                        className="px-2.5 py-1 rounded-lg border border-app-green/40 bg-app-green/5 text-app-green hover:bg-app-green hover:text-white text-[11px] font-semibold transition-colors cursor-pointer"
                                                                    >
                                                                        Assign Another Partner
                                                                    </button>
                                                                    <button
                                                                        type="button"
                                                                        disabled={isSaving}
                                                                        onClick={() =>
                                                                            handleCancelActiveOrder(
                                                                                order
                                                                            )
                                                                        }
                                                                        className="px-2.5 py-1 rounded-lg border border-red-200 bg-red-50 text-red-700 hover:bg-red-100 text-[11px] font-semibold transition-colors cursor-pointer disabled:opacity-50"
                                                                    >
                                                                        Cancel
                                                                    </button>
                                                                </div>
                                                            </div>
                                                        ) : (
                                                            <div className="space-y-1.5">
                                                                <p className="text-[11px] text-amber-700 flex items-center gap-1 font-medium">
                                                                    <RadioIcon className="size-3 animate-pulse shrink-0" />
                                                                    Waiting for nearby partner (
                                                                    {order.nearbyRadiusKm || 15} km)
                                                                </p>
                                                                <div className="flex items-center gap-2">
                                                                    <button
                                                                        type="button"
                                                                        onClick={() =>
                                                                            setDispatchOrder(order)
                                                                        }
                                                                        className="px-2.5 py-1 rounded-lg border border-app-green/40 bg-app-green/5 text-app-green hover:bg-app-green hover:text-white text-[11px] font-semibold transition-colors cursor-pointer"
                                                                    >
                                                                        Assign Manually / Map
                                                                    </button>
                                                                    <button
                                                                        type="button"
                                                                        disabled={isSaving}
                                                                        onClick={() =>
                                                                            handleCancelActiveOrder(
                                                                                order
                                                                            )
                                                                        }
                                                                        className="px-2.5 py-1 rounded-lg border border-red-200 bg-red-50 text-red-700 hover:bg-red-100 text-[11px] font-semibold transition-colors cursor-pointer disabled:opacity-50"
                                                                    >
                                                                        Cancel
                                                                    </button>
                                                                </div>
                                                            </div>
                                                        )}
                                                    </div>
                                                )}

                                                {/* Terminal stages: Delivered / Cancelled */}
                                                {order.status === "Delivered" && (
                                                    <div className="space-y-1">
                                                        <span
                                                            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold border ${statusBadgeStyles.Delivered}`}
                                                        >
                                                            <CheckIcon className="size-3" />
                                                            Delivered
                                                        </span>
                                                        {order.deliveryPartner && (
                                                            <p className="text-[11px] text-zinc-500">
                                                                By {order.deliveryPartner.name}
                                                            </p>
                                                        )}
                                                    </div>
                                                )}

                                                {order.status === "Cancelled" && (
                                                    <span
                                                        className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold border ${statusBadgeStyles.Cancelled}`}
                                                    >
                                                        <XCircleIcon className="size-3" />
                                                        Cancelled
                                                    </span>
                                                )}
                                            </td>
                                        </tr>
                                    );
                                })
                            )}
                        </tbody>
                    </table>
                </div>
            </div>

            {/* Out for Delivery Dispatch Modal */}
            {dispatchOrder && (
                <DispatchDeliveryModal
                    order={dispatchOrder}
                    initialMode="manual"
                    onClose={() => setDispatchOrder(null)}
                    onDispatched={(updatedOrder) => {
                        replaceOrder(updatedOrder);
                        triggerNotificationsRefresh();
                        setDispatchOrder(null);
                    }}
                />
            )}
        </>
    );
}
