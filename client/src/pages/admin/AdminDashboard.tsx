import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
    UsersIcon,
    StoreIcon,
    TruckIcon,
    ShoppingBagIcon,
    PackageIcon,
    BanknoteIcon,
    ArrowRightIcon,
    RefreshCwIcon,
} from "lucide-react";
import toast from "react-hot-toast";
import Loading from "../../components/Loading";
import AdminProfileModal from "../../components/admin/AdminProfileModal";
import { statusColors } from "../../assets/assets";
import { normalizeBackendOrder, useAppContext } from "../../context/AppContext";
import type { Order } from "../../types";

interface AdminStats {
    totalUsers: number;
    activeUsers: number;
    totalSellers: number;
    totalDeliveryPartners: number;
    totalProducts: number;
    totalOrders: number;
    totalRevenue: number;
    recentOrders: Order[];
}

export default function AdminDashboard() {
    const { currency, axios, setIsAdmin, navigate } = useAppContext();
    const [stats, setStats] = useState<AdminStats | null>(null);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [selectedCustomerId, setSelectedCustomerId] = useState<string | null>(null);

    const fetchDashboard = useCallback(
        async (showRefreshSpinner = false) => {
            if (showRefreshSpinner) setRefreshing(true);
            try {
                const { data } = await axios.get("/api/admin/dashboard");
                if (data.success && data.stats) {
                    setStats({
                        ...data.stats,
                        recentOrders: (data.stats.recentOrders || []).map(normalizeBackendOrder),
                    });
                } else {
                    if (data.message === "Not Authorized") {
                        setIsAdmin(false);
                        toast.error("Admin session expired. Please sign in again.");
                        navigate("/admin/login");
                        return;
                    }
                    toast.error(data.message || "Failed to load admin overview");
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
                const { data } = await axios.get("/api/admin/dashboard");
                if (!active) return;
                if (data.success && data.stats) {
                    setStats({
                        ...data.stats,
                        recentOrders: (data.stats.recentOrders || []).map(normalizeBackendOrder),
                    });
                } else {
                    if (data.message === "Not Authorized") {
                        setIsAdmin(false);
                        toast.error("Admin session expired. Please sign in again.");
                        navigate("/admin/login");
                        return;
                    }
                    toast.error(data.message || "Failed to load admin overview");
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
            fetchDashboard();
        };
        const handleVisibilityChange = () => {
            if (document.visibilityState === "visible") {
                fetchDashboard();
            }
        };
        window.addEventListener("focus", handleFocus);
        document.addEventListener("visibilitychange", handleVisibilityChange);
        return () => {
            window.removeEventListener("focus", handleFocus);
            document.removeEventListener("visibilitychange", handleVisibilityChange);
        };
    }, [fetchDashboard]);

    if (loading) return <Loading />;

    const cards = [
        {
            label: "Customers",
            value: stats?.totalUsers ?? 0,
            sub: `${stats?.activeUsers ?? 0} active`,
            icon: UsersIcon,
            to: "/admin/users",
        },
        {
            label: "Sellers",
            value: stats?.totalSellers ?? 0,
            sub: "Manage stores",
            icon: StoreIcon,
            to: "/admin/sellers",
        },
        {
            label: "Delivery Partners",
            value: stats?.totalDeliveryPartners ?? 0,
            sub: "Manage riders",
            icon: TruckIcon,
            to: "/admin/delivery-partners",
        },
        {
            label: "Total Orders",
            value: stats?.totalOrders ?? 0,
            sub: "View all orders",
            icon: ShoppingBagIcon,
            to: "/admin/orders",
        },
        {
            label: "Products",
            value: stats?.totalProducts ?? 0,
            sub: "Listed items",
            icon: PackageIcon,
        },
        {
            label: "Total Revenue",
            value: `${currency}${(stats?.totalRevenue ?? 0).toFixed(0)}`,
            sub: "Platform volume",
            icon: BanknoteIcon,
        },
    ];

    return (
        <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                    <h1 className="text-xl font-semibold text-zinc-900">Platform Overview</h1>
                    <p className="text-sm text-app-text-light mt-0.5">
                        Manage customers, sellers, and delivery partners across KisanKo.
                    </p>
                </div>
                <button
                    type="button"
                    onClick={() => fetchDashboard(true)}
                    disabled={refreshing}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white border border-app-border text-xs font-semibold text-zinc-700 hover:border-app-green hover:text-app-green transition-colors cursor-pointer disabled:opacity-60"
                >
                    <RefreshCwIcon
                        className={`size-3.5 ${refreshing ? "animate-spin" : ""}`}
                    />
                    {refreshing ? "Refreshing..." : "Refresh"}
                </button>
            </div>

            {/* Stat Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
                {cards.map((card) => {
                    const inner = (
                        <div className="bg-white rounded-2xl p-5 border border-app-border hover:border-app-green/30 transition-colors flex justify-between items-start gap-3 h-full">
                            <div>
                                <p className="text-2xl font-semibold text-zinc-900">{card.value}</p>
                                <p className="text-sm font-medium text-zinc-700 mt-0.5">{card.label}</p>
                                <p className="text-xs text-app-text-light mt-1 flex items-center gap-1">
                                    {card.sub}
                                    {card.to && <ArrowRightIcon className="size-3" />}
                                </p>
                            </div>
                            <div className="size-10 rounded-xl flex-center bg-orange-50 text-orange-600 shrink-0">
                                <card.icon className="size-5" />
                            </div>
                        </div>
                    );

                    return card.to ? (
                        <Link key={card.label} to={card.to} className="block">
                            {inner}
                        </Link>
                    ) : (
                        <div key={card.label}>{inner}</div>
                    );
                })}
            </div>

            {/* Recent Orders */}
            <div className="bg-white rounded-2xl border border-app-border overflow-hidden">
                <div className="px-6 py-5 border-b border-app-border flex items-center justify-between">
                    <h2 className="text-lg font-semibold text-zinc-900">Recent Platform Orders</h2>
                    <Link
                        to="/admin/orders"
                        className="text-sm font-medium text-app-orange hover:text-app-orange-dark transition-colors"
                    >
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
                                    <td colSpan={6} className="px-6 py-8 text-center text-zinc-500">
                                        No orders yet.
                                    </td>
                                </tr>
                            ) : (
                                stats.recentOrders.map((order) => {
                                    const customer =
                                        typeof order.user === "object" && order.user !== null
                                            ? order.user
                                            : null;
                                    return (
                                        <tr key={order._id} className="hover:bg-zinc-50/50 transition-colors">
                                            <td className="px-6 py-4 font-mono text-xs text-zinc-500">
                                                #{order._id.slice(-6).toUpperCase()}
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
                                            </td>
                                            <td className="px-6 py-4 text-zinc-600">
                                                {order.items?.length || 0} items
                                            </td>
                                            <td className="px-6 py-4 font-medium">
                                                {currency}
                                                {order.total?.toFixed(2)}
                                            </td>
                                            <td className="px-6 py-4">
                                                <span
                                                    className={`px-2.5 py-1 rounded-full text-xs font-semibold ${
                                                        statusColors[order.status] ||
                                                        "bg-zinc-100 text-zinc-600"
                                                    }`}
                                                >
                                                    {order.status}
                                                </span>
                                            </td>
                                            <td className="px-6 py-4 text-zinc-500">
                                                {new Date(order.createdAt).toLocaleDateString()}
                                            </td>
                                        </tr>
                                    );
                                })
                            )}
                        </tbody>
                    </table>
                </div>
            </div>
            <AdminProfileModal
                role="customer"
                profileId={selectedCustomerId}
                onClose={() => setSelectedCustomerId(null)}
            />
        </div>
    );
}
