import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { CalendarIcon, ChevronRightIcon, PackageIcon } from "lucide-react";
import { useAppContext } from "../context/AppContext";
import { statusColors } from "../assets/assets";
import Loading from "../components/Loading";

type OrderTab = "All Orders" | "Placed" | "Packed" | "Out for Delivery" | "Delivered" | "Cancelled";

const TABS: OrderTab[] = ["All Orders", "Placed", "Packed", "Out for Delivery", "Delivered", "Cancelled"];

const MyOrders = () => {
    const { currency, user, authLoading, navigate, orders, fetchUserOrders } = useAppContext();
    const [activeTab, setActiveTab] = useState<OrderTab>("All Orders");

    useEffect(() => {
        if (!authLoading && !user) {
            navigate("/login", { replace: true });
            return;
        }
        if (user) {
            fetchUserOrders();
        }
    }, [authLoading, user, navigate, fetchUserOrders]);

    const filteredOrders = useMemo(() => {
        if (activeTab === "All Orders") return orders;
        return orders.filter((order) => order.status === activeTab);
    }, [orders, activeTab]);

    if (authLoading) return <Loading />;
    if (!user) return null;

    return (
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-10 pb-16 min-h-[65vh] animate-fade-in">
            {/* Heading */}
            <h1 className="text-2xl sm:text-3xl font-bold text-app-green mb-6">My Orders</h1>

            {/* Tab System */}
            <div className="flex items-center gap-2 flex-wrap mb-6">
                {TABS.map((tab) => {
                    const isActive = activeTab === tab;
                    return (
                        <button
                            key={tab}
                            type="button"
                            onClick={() => setActiveTab(tab)}
                            className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                                isActive
                                    ? "bg-app-green text-white"
                                    : "bg-white border border-app-border text-app-text hover:border-app-green"
                            }`}
                        >
                            {tab}
                        </button>
                    );
                })}
            </div>

            {/* Order Listing */}
            {filteredOrders.length === 0 ? (
                <div className="bg-white rounded-xl border border-app-border p-12 text-center">
                    <div className="size-14 rounded-full bg-app-cream flex-center mx-auto mb-3">
                        <PackageIcon className="size-7 text-app-green/45" />
                    </div>
                    <h3 className="text-base font-bold text-app-green mb-1">No orders found</h3>
                    <p className="text-xs text-app-text-light mb-5">
                        {activeTab === "All Orders"
                            ? "You haven't placed any orders yet."
                            : `No orders with status "${activeTab}".`}
                    </p>
                    <Link
                        to="/products"
                        className="inline-block px-5 py-2.5 rounded-lg bg-app-green text-white text-sm font-medium hover:bg-app-green-light"
                    >
                        Shop Groceries
                    </Link>
                </div>
            ) : (
                <div className="space-y-4">
                    {filteredOrders.map((order) => {
                        const badgeClass =
                            statusColors[order.status] || "bg-gray-100 text-gray-700";
                        const formattedDate = new Date(order.createdAt).toLocaleDateString(
                            "en-US",
                            {
                                month: "short",
                                day: "numeric",
                                year: "numeric",
                            }
                        );

                        return (
                            <Link
                                key={order._id}
                                to={`/orders/${order._id}`}
                                className="block bg-white rounded-xl border border-app-border p-5 hover:border-app-green/40 hover:shadow-sm transition-all"
                            >
                                {/* Top Row: Order ID, Date, Status Badge */}
                                <div className="flex items-start justify-between gap-4">
                                    <div>
                                        <h2 className="text-sm sm:text-base font-bold text-app-green">
                                            Order #{order._id.slice(-8).toUpperCase()}
                                        </h2>
                                        <p className="flex items-center gap-1.5 text-xs text-app-text-light mt-1">
                                            <CalendarIcon className="size-3.5" />
                                            <span>{formattedDate}</span>
                                        </p>
                                    </div>

                                    <div className="flex items-center gap-2 shrink-0">
                                        <span
                                            className={`px-3 py-1 rounded-full text-xs font-medium ${badgeClass}`}
                                        >
                                            {order.status}
                                        </span>
                                        <ChevronRightIcon className="size-4 text-app-text-light" />
                                    </div>
                                </div>

                                {/* Middle Row: Item Thumbnails */}
                                <div className="flex items-center gap-2.5 my-4 overflow-x-auto no-scrollbar">
                                    {order.items.map((item) => (
                                        <div
                                            key={`${order._id}-${item.product}`}
                                            className="size-14 rounded-lg bg-app-cream border border-app-border/70 p-1.5 flex-center shrink-0"
                                            title={`${item.name} × ${item.quantity}`}
                                        >
                                            <img
                                                src={item.image}
                                                alt={item.name}
                                                className="max-h-full max-w-full object-contain"
                                            />
                                        </div>
                                    ))}
                                </div>

                                {/* Bottom Row: Item Count & Total */}
                                <div className="flex items-center justify-between pt-3 border-t border-app-border/60 text-sm">
                                    <span className="text-xs text-app-text-light">
                                        {order.items.length}{" "}
                                        {order.items.length === 1 ? "item" : "items"}
                                    </span>
                                    <span className="font-bold text-app-green">
                                        {currency}
                                        {order.total.toFixed(2)}
                                    </span>
                                </div>
                            </Link>
                        );
                    })}
                </div>
            )}
        </div>
    );
};

export default MyOrders;
