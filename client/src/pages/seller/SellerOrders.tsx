import { useState, useEffect } from "react";
import toast from "react-hot-toast";
import type { Order } from "../../types";
import Loading from "../../components/Loading";
import { normalizeBackendOrder, useAppContext } from "../../context/AppContext";

export default function SellerOrders() {
    const { currency, axios } = useAppContext();

    const [orders, setOrders] = useState<Order[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchOrders = async () => {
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
            }
        };

        fetchOrders();
    }, [axios]);

    const handleStatusChange = async (id: string, newStatus: string) => {
        setOrders((prev) =>
            prev.map((order) => (order._id === id ? { ...order, status: newStatus } : order))
        );
        toast.success(`Order status updated to ${newStatus}`);
    };

    const statusOptions = [
        "Placed",
        "Confirmed",
        "Packed",
        "Out for Delivery",
        "Delivered",
        "Cancelled",
    ];
    const statusColors: Record<string, string> = {
        Placed: "bg-blue-100 text-blue-800",
        Confirmed: "bg-amber-100 text-amber-800",
        Assigned: "bg-indigo-100 text-indigo-800",
        Packed: "bg-cyan-100 text-cyan-800",
        "Out for Delivery": "bg-purple-100 text-purple-800",
        Delivered: "bg-green-100 text-green-800",
        Cancelled: "bg-red-100 text-red-800",
    };

    if (loading) return <Loading />;

    return (
        <div className="bg-white rounded-2xl shadow-sm border border-app-border overflow-hidden">
            <div className="px-6 py-5 border-b border-app-border">
                <h2 className="text-xl font-semibold text-zinc-900">Orders</h2>
            </div>
            <div className="overflow-x-auto">
                <table className="w-full text-left text-sm whitespace-nowrap">
                    <thead className="bg-app-cream/50 text-zinc-500 uppercase text-xs font-semibold">
                        <tr>
                            <th className="px-6 py-4">Order Details</th>
                            <th className="px-6 py-4">Customer</th>
                            <th className="px-6 py-4">Total</th>
                            <th className="px-6 py-4">Status</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-app-border">
                        {orders.length === 0 ? (
                            <tr>
                                <td colSpan={4} className="px-6 py-8 text-center text-zinc-500">
                                    No orders found.
                                </td>
                            </tr>
                        ) : (
                            orders.map((order) => {
                                const customer =
                                    typeof order.user === "object" && order.user !== null
                                        ? order.user
                                        : null;
                                return (
                                    <tr
                                        key={order._id}
                                        className="hover:bg-zinc-50/50 transition-colors"
                                    >
                                        <td className="px-6 py-4">
                                            <p className="font-semibold text-zinc-900">
                                                #{order._id.slice(-6).toUpperCase()}
                                            </p>
                                            <p className="text-xs text-zinc-500">
                                                {order.items
                                                    .map((it) => `${it.name} × ${it.quantity}`)
                                                    .join(", ")}
                                            </p>
                                            <p className="text-[11px] text-zinc-400">
                                                {new Date(order.createdAt).toLocaleString()} ·{" "}
                                                {order.paymentType || "COD"} (
                                                {order.isPaid ? "Paid" : "Pending"})
                                            </p>
                                        </td>
                                        <td className="px-6 py-4">
                                            <p className="font-medium text-zinc-900">
                                                {customer?.name || "Customer"}
                                            </p>
                                            <p className="text-xs text-zinc-500">
                                                {customer?.email ||
                                                    `${order.shippingAddress.address}, ${order.shippingAddress.city}`}
                                            </p>
                                        </td>
                                        <td className="px-6 py-4 font-medium">
                                            {currency}
                                            {order.total.toFixed(2)}
                                        </td>
                                        <td className="px-6 py-4">
                                            <select
                                                value={order.status}
                                                onChange={(e) =>
                                                    handleStatusChange(order._id, e.target.value)
                                                }
                                                className={`px-3 py-1.5 rounded-lg text-xs font-semibold border-r-8 border-transparent outline-none cursor-pointer leading-tight ${
                                                    statusColors[order.status] ||
                                                    "bg-zinc-100 text-zinc-800"
                                                }`}
                                            >
                                                {statusOptions.map((s) => (
                                                    <option key={s} value={s}>
                                                        {s}
                                                    </option>
                                                ))}
                                            </select>
                                        </td>
                                    </tr>
                                );
                            })
                        )}
                    </tbody>
                </table>
            </div>
        </div>
    );
}
