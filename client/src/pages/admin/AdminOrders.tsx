import { useCallback, useEffect, useMemo, useState } from "react";
import {
    MapIcon,
    MapPinIcon,
    RefreshCwIcon,
    SearchIcon,
    ShoppingBagIcon,
    TruckIcon,
} from "lucide-react";
import toast from "react-hot-toast";
import Loading from "../../components/Loading";
import AdminProfileModal from "../../components/admin/AdminProfileModal";
import AdminLocationMapModal from "../../components/admin/AdminLocationMapModal";
import { statusColors } from "../../assets/assets";
import { normalizeBackendOrder, useAppContext } from "../../context/AppContext";
import type { Order } from "../../types";

const STATUS_FILTERS = [
    "All",
    "Placed",
    "Packed",
    "Out for Delivery",
    "Delivered",
    "Cancelled",
] as const;

type StatusFilter = (typeof STATUS_FILTERS)[number];

export default function AdminOrders() {
    const { currency, axios, setIsAdmin, navigate } = useAppContext();
    const [orders, setOrders] = useState<Order[]>([]);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [search, setSearch] = useState("");
    const [statusFilter, setStatusFilter] = useState<StatusFilter>("All");
    const [selectedCustomerId, setSelectedCustomerId] = useState<string | null>(null);
    const [mapOrderId, setMapOrderId] = useState<string | null>(null);

    const fetchOrders = useCallback(
        async (showRefreshSpinner = false) => {
            if (showRefreshSpinner) setRefreshing(true);
            try {
                const { data } = await axios.get("/api/admin/orders");
                if (data.success) {
                    setOrders((data.orders || []).map(normalizeBackendOrder));
                } else {
                    if (data.message === "Not Authorized") {
                        setIsAdmin(false);
                        toast.error("Admin session expired. Please sign in again.");
                        navigate("/admin/login");
                        return;
                    }
                    toast.error(data.message || "Failed to load orders");
                }
            } catch (error) {
                const message = error instanceof Error ? error.message : "Something went wrong";
                toast.error(message);
            } finally {
                setLoading(false);
                setRefreshing(false);
            }
        },
        [axios, navigate, setIsAdmin]
    );

    useEffect(() => {
        let active = true;
        const load = async () => {
            try {
                const { data } = await axios.get("/api/admin/orders");
                if (!active) return;
                if (data.success) {
                    setOrders((data.orders || []).map(normalizeBackendOrder));
                } else {
                    if (data.message === "Not Authorized") {
                        setIsAdmin(false);
                        toast.error("Admin session expired. Please sign in again.");
                        navigate("/admin/login");
                        return;
                    }
                    toast.error(data.message || "Failed to load orders");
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
    }, [axios, navigate, setIsAdmin]);

    useEffect(() => {
        const handleFocus = () => {
            fetchOrders();
        };
        const handleVisibilityChange = () => {
            if (document.visibilityState === "visible") {
                fetchOrders();
            }
        };
        window.addEventListener("focus", handleFocus);
        document.addEventListener("visibilitychange", handleVisibilityChange);
        return () => {
            window.removeEventListener("focus", handleFocus);
            document.removeEventListener("visibilitychange", handleVisibilityChange);
        };
    }, [fetchOrders]);

    const filteredOrders = useMemo(() => {
        const q = search.trim().toLowerCase();
        return orders.filter((order) => {
            if (statusFilter !== "All" && order.status !== statusFilter) {
                return false;
            }
            if (!q) return true;

            const customer =
                typeof order.user === "object" && order.user !== null ? order.user : null;
            const shortId = order._id.slice(-6).toLowerCase();
            const itemNames = order.items.map((it) => it.name.toLowerCase()).join(" ");
            const addrText = `${order.shippingAddress.address} ${order.shippingAddress.city}`.toLowerCase();

            return (
                order._id.toLowerCase().includes(q) ||
                shortId.includes(q) ||
                (customer?.name || "").toLowerCase().includes(q) ||
                (customer?.email || "").toLowerCase().includes(q) ||
                itemNames.includes(q) ||
                addrText.includes(q)
            );
        });
    }, [orders, search, statusFilter]);

    if (loading) return <Loading />;

    return (
        <div className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                    <h1 className="text-xl font-semibold text-zinc-900">
                        Platform Orders ({orders.length})
                    </h1>
                    <p className="text-sm text-app-text-light mt-0.5">
                        Track all customer orders, payment states, and delivery progress across KisanKo.
                    </p>
                </div>
                <div className="flex items-center gap-2.5 w-full sm:w-auto">
                    <div className="relative flex-1 sm:w-64">
                        <SearchIcon className="size-4 text-zinc-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                        <input
                            type="text"
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            placeholder="Search ID, customer, item..."
                            className="w-full pl-10 pr-4 py-2 text-sm rounded-xl bg-white border border-app-border focus:border-app-green outline-none"
                        />
                    </div>
                    <button
                        type="button"
                        onClick={() => fetchOrders(true)}
                        disabled={refreshing}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white border border-app-border text-xs font-semibold text-zinc-700 hover:border-app-green hover:text-app-green transition-colors cursor-pointer disabled:opacity-60 shrink-0"
                    >
                        <RefreshCwIcon
                            className={`size-3.5 ${refreshing ? "animate-spin" : ""}`}
                        />
                        {refreshing ? "Refreshing..." : "Refresh"}
                    </button>
                </div>
            </div>

            {/* Status Filter Pills */}
            <div className="flex items-center gap-2 flex-wrap">
                {STATUS_FILTERS.map((status) => {
                    const count =
                        status === "All"
                            ? orders.length
                            : orders.filter((o) => o.status === status).length;
                    const active = statusFilter === status;
                    return (
                        <button
                            key={status}
                            type="button"
                            onClick={() => setStatusFilter(status)}
                            className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                                active
                                    ? "bg-app-green text-white"
                                    : "bg-white border border-app-border text-zinc-600 hover:border-app-green hover:text-app-green"
                            }`}
                        >
                            {status} ({count})
                        </button>
                    );
                })}
            </div>

            {filteredOrders.length === 0 ? (
                <div className="text-center py-16 bg-white rounded-2xl border border-app-border">
                    <ShoppingBagIcon className="size-12 text-app-border mx-auto mb-3" />
                    <p className="text-lg font-semibold text-zinc-900 mb-1">No orders found</p>
                    <p className="text-sm text-zinc-500">
                        {search || statusFilter !== "All"
                            ? "Try adjusting your search or status filter."
                            : "Orders placed by customers will appear here."}
                    </p>
                </div>
            ) : (
                <div className="bg-white rounded-2xl border border-app-border overflow-hidden">
                    <div className="overflow-x-auto">
                        <table className="w-full text-left text-sm">
                            <thead className="bg-app-cream/50 text-zinc-500 uppercase text-xs font-semibold whitespace-nowrap">
                                <tr>
                                    <th className="px-6 py-3.5">Order &amp; Items</th>
                                    <th className="px-6 py-3.5">Customer &amp; Address</th>
                                    <th className="px-6 py-3.5">Payment</th>
                                    <th className="px-6 py-3.5">Total</th>
                                    <th className="px-6 py-3.5">Status</th>
                                    <th className="px-6 py-3.5">Placed</th>
                                    <th className="px-6 py-3.5 text-right">Map</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-app-border">
                                {filteredOrders.map((order) => {
                                    const customer =
                                        typeof order.user === "object" && order.user !== null
                                            ? order.user
                                            : null;
                                    const isOnlineUnpaid =
                                        order.paymentType === "Online" && !order.isPaid;

                                    return (
                                        <tr
                                            key={order._id}
                                            className="hover:bg-zinc-50/50 transition-colors align-top"
                                        >
                                            <td className="px-6 py-4">
                                                <p className="font-mono text-xs font-semibold text-zinc-900">
                                                    #{order._id.slice(-6).toUpperCase()}
                                                </p>
                                                <p className="text-xs text-zinc-600 mt-0.5 max-w-xs">
                                                    {order.items
                                                        .map((it) => `${it.name} × ${it.quantity}`)
                                                        .join(", ")}
                                                </p>
                                                {order.deliveryPartner && (
                                                    <p className="text-[11px] text-app-green flex items-center gap-1 mt-1">
                                                        <TruckIcon className="size-3 shrink-0" />
                                                        <span>{order.deliveryPartner.name}</span>
                                                    </p>
                                                )}
                                            </td>
                                            <td className="px-6 py-4">
                                                {customer?._id ? (
                                                    <button
                                                        type="button"
                                                        onClick={() =>
                                                            setSelectedCustomerId(customer._id)
                                                        }
                                                        className="text-left group cursor-pointer"
                                                    >
                                                        <p className="font-medium text-zinc-900 group-hover:text-app-green group-hover:underline transition-colors">
                                                            {customer.name || "—"}
                                                        </p>
                                                        <p className="text-xs text-zinc-500">
                                                            {customer.email || ""}
                                                        </p>
                                                    </button>
                                                ) : (
                                                    <>
                                                        <p className="font-medium text-zinc-900">
                                                            {customer?.name || "—"}
                                                        </p>
                                                        <p className="text-xs text-zinc-500">
                                                            {customer?.email || ""}
                                                        </p>
                                                    </>
                                                )}
                                                {(order.shippingAddress.address ||
                                                    order.shippingAddress.city) && (
                                                    <p className="text-[11px] text-zinc-500 flex items-center gap-1 mt-1 max-w-xs truncate">
                                                        <MapPinIcon className="size-3 text-app-orange shrink-0" />
                                                        <span>
                                                            {[
                                                                order.shippingAddress.address,
                                                                order.shippingAddress.city,
                                                            ]
                                                                .filter(Boolean)
                                                                .join(", ")}
                                                        </span>
                                                    </p>
                                                )}
                                            </td>
                                            <td className="px-6 py-4 whitespace-nowrap">
                                                <p className="text-xs font-medium text-zinc-800">
                                                    {order.paymentType || "COD"}
                                                </p>
                                                <span
                                                    className={`inline-block mt-1 px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                                                        order.isPaid
                                                            ? "bg-green-100 text-green-700"
                                                            : isOnlineUnpaid
                                                              ? "bg-amber-100 text-amber-800"
                                                              : "bg-zinc-100 text-zinc-600"
                                                    }`}
                                                >
                                                    {order.isPaid
                                                        ? "Paid"
                                                        : isOnlineUnpaid
                                                          ? "Payment Pending"
                                                          : "Pay on Delivery"}
                                                </span>
                                            </td>
                                            <td className="px-6 py-4 font-semibold text-zinc-900 whitespace-nowrap">
                                                {currency}
                                                {order.total.toFixed(2)}
                                            </td>
                                            <td className="px-6 py-4 whitespace-nowrap">
                                                <span
                                                    className={`px-2.5 py-1 rounded-full text-xs font-semibold ${
                                                        statusColors[order.status] ||
                                                        "bg-zinc-100 text-zinc-600"
                                                    }`}
                                                >
                                                    {order.status}
                                                </span>
                                            </td>
                                            <td className="px-6 py-4 text-xs text-zinc-500 whitespace-nowrap">
                                                {new Date(order.createdAt).toLocaleString()}
                                            </td>
                                            <td className="px-6 py-4 text-right whitespace-nowrap">
                                                <button
                                                    type="button"
                                                    onClick={() => setMapOrderId(order._id)}
                                                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-app-border bg-white hover:border-app-green hover:text-app-green text-xs font-semibold text-zinc-700 transition-colors cursor-pointer"
                                                >
                                                    <MapIcon className="size-3.5" />
                                                    Live Map
                                                </button>
                                            </td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    </div>
                </div>
            )}

            <AdminProfileModal
                role="customer"
                profileId={selectedCustomerId}
                onClose={() => setSelectedCustomerId(null)}
            />

            <AdminLocationMapModal
                target={
                    mapOrderId && orders.find((o) => o._id === mapOrderId)
                        ? {
                              kind: "order",
                              order: orders.find((o) => o._id === mapOrderId)!,
                          }
                        : null
                }
                onClose={() => setMapOrderId(null)}
                onRefresh={() => fetchOrders(true)}
                refreshing={refreshing}
            />
        </div>
    );
}
