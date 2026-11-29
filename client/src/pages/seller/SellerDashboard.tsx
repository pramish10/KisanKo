import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { PackageIcon, UsersIcon, ShoppingBagIcon, AlertTriangleIcon } from "lucide-react";
import toast from "react-hot-toast";
import Loading from "../../components/Loading";
import { statusColors } from "../../assets/assets";
import { normalizeBackendOrder, useAppContext } from "../../context/AppContext";
import type { Order } from "../../types";

interface Stats {
    totalOrders: number;
    totalUsers: number;
    totalProducts: number;
    outOfStock: number;
    recentOrders: Order[];
}

export default function SellerDashboard() {

    const { currency, axios } = useAppContext();

    const [stats, setStats] = useState<Stats | null>(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchDashboard = async () => {
            try {
                const { data } = await axios.get("/api/seller/dashboard");
                if (data.success && data.stats) {
                    setStats({
                        ...data.stats,
                        recentOrders: (data.stats.recentOrders || []).map(normalizeBackendOrder),
                    });
                } else {
                    toast.error(data.message || "Failed to load dashboard");
                }
            } catch (error) {
                const message = error instanceof Error ? error.message : "Something went wrong";
                toast.error(message);
            } finally {
                setLoading(false);
            }
        };

        fetchDashboard();
    }, [axios]);

    const cards = [
        { label: "Total Orders", value: stats?.totalOrders ?? 0, icon: ShoppingBagIcon },
        { label: "Total Users", value: stats?.totalUsers ?? 0, icon: UsersIcon },
        { label: "Total Products", value: stats?.totalProducts ?? 0, icon: PackageIcon },
        { label: "Out of Stock", value: stats?.outOfStock ?? 0, icon: AlertTriangleIcon },
    ];

    if (loading) return <Loading />;

    return (
        <div className="space-y-6">
            {/* Stat Cards */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                {cards.map((card) => (
                    <div key={card.label} className="bg-white rounded-2xl p-5 border border-app-border flex justify-between gap-3">
                        <div>
                            <p className="text-2xl font-semibold text-zinc-900">{card.value}</p>
                            <p className="text-sm text-app-text-light">{card.label}</p>
                        </div>
                        <div className="size-10 rounded-xl flex-center bg-orange-50 text-orange-600">
                            <card.icon className="size-5" />
                        </div>
                    </div>
                ))}
            </div>

            {/* Recent Orders */}
            <div className="bg-white rounded-2xl border border-app-border overflow-hidden">
                <div className="px-6 py-5 border-b border-app-border flex items-center justify-between">
                    <h2 className="text-lg font-semibold text-zinc-900">Recent Orders</h2>
                    <Link to="/seller/orders" className="text-sm font-medium text-app-orange hover:text-app-orange-dark transition-colors">
                        View All →
                    </Link>
                </div>
                <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm whitespace-nowrap">
                        <thead className="bg-app-cream/50 text-zinc-500 uppercase text-xs font-semibold">
                            <tr>
                                <th className="px-6 py-3">Order ID</th>
                                <th className="px-6 py-3">Customer</th>
                                <th className="px-6 py-3">Items</th>
                                <th className="px-6 py-3">Total</th>
                                <th className="px-6 py-3">Status</th>
                                <th className="px-6 py-3">Date</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-app-border">
                            {!stats || stats.recentOrders.length === 0 ? (
                                <tr>
                                    <td colSpan={6} className="px-6 py-8 text-center text-zinc-500">No orders yet.</td>
                                </tr>
                            ) : (
                                stats.recentOrders.map((order) => {
                                    const customer =
                                        typeof order.user === "object" && order.user !== null
                                            ? order.user
                                            : null;
                                    return (
                                        <tr key={order._id} className="hover:bg-zinc-50/50 transition-colors">
                                            <td className="px-6 py-4 font-mono text-xs text-zinc-500">#{order._id.slice(-6).toUpperCase()}</td>
                                            <td className="px-6 py-4">
                                                <p className="font-medium text-zinc-900">{customer?.name || "—"}</p>
                                                <p className="text-xs text-zinc-500">{customer?.email || ""}</p>
                                            </td>
                                            <td className="px-6 py-4 text-zinc-600">{order.items?.length || 0} items</td>
                                            <td className="px-6 py-4 font-medium">{currency}{order.total?.toFixed(2)}</td>
                                            <td className="px-6 py-4">
                                                <span className={`px-2.5 py-1 rounded-full text-xs font-semibold ${statusColors[order.status] || "bg-zinc-100 text-zinc-600"}`}>
                                                    {order.status}
                                                </span>
                                            </td>
                                            <td className="px-6 py-4 text-zinc-500">{new Date(order.createdAt).toLocaleDateString()}</td>
                                        </tr>
                                    );
                                })
                            )}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    );
}
