import { NavLink, Outlet } from "react-router-dom";
import { PlusIcon, PackageSearchIcon, ShoppingBagIcon, LogOutIcon, BarChart3Icon, StoreIcon, Truck } from "lucide-react";
import toast from "react-hot-toast";
import Navbar from "../../components/Navbar";
import { useAppContext } from "../../context/AppContext";

export default function SellerLayout() {
    const { axios, navigate, setIsSeller } = useAppContext();

    const sellerLinkData = [
        { to: "/seller", label: "Dashboard", icon: BarChart3Icon },
        { to: "/seller/products/new", label: "Add Product", icon: PlusIcon },
        { to: "/seller/products", label: "Products", icon: PackageSearchIcon },
        { to: "/seller/orders", label: "Orders", icon: ShoppingBagIcon },
        { to: "/seller/delivery-partners", label: "Delivery Partners", icon: Truck },
    ];

    const logout = async () => {
        try {
            const { data } = await axios.get("/api/seller/logout");
            if (data.success) {
                toast.success(data.message);
                setIsSeller(false);
                navigate("/");
            } else {
                toast.error(data.message);
            }
        } catch (error) {
            const message = error instanceof Error ? error.message : "Something went wrong";
            toast.error(message);
        }
    };

    return (
        <div className="h-screen overflow-hidden">
            <div className="max-lg:hidden">
                <Navbar />
            </div>
            <div className="flex flex-col h-full lg:flex-row gap-8 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 animate-fade-in">
                {/* Seller Sidebar */}
                <aside className="w-full lg:w-64 shrink-0 h-fit bg-white rounded-2xl p-4 border border-app-border">
                    <div className="pb-4 mb-4 border-b border-app-border">
                        <h2 className="text-lg font-semibold text-app-green flex items-center gap-2 px-2">
                            <StoreIcon className="size-5 text-green-900" /> Seller Panel
                        </h2>
                    </div>
                    <nav className="flex flex-col gap-1.5">
                        {sellerLinkData.map((link) => (
                            <NavLink
                                key={link.to}
                                to={link.to}
                                end={true}
                                className={({ isActive }) =>
                                    `flex items-center gap-3 p-2.5 rounded-md text-sm transition-colors ${
                                        isActive
                                            ? "bg-app-green text-white"
                                            : "text-app-text-light hover:bg-orange-50 hover:text-zinc-900"
                                    }`
                                }
                            >
                                <link.icon className="size-4" /> {link.label}
                            </NavLink>
                        ))}
                        <button
                            type="button"
                            onClick={logout}
                            className="flex items-center gap-3 p-2.5 rounded-md text-sm text-app-text-light hover:bg-red-50 hover:text-red-600 transition-colors cursor-pointer text-left"
                        >
                            <LogOutIcon className="size-4" /> Logout
                        </button>
                    </nav>
                </aside>
                <main className="flex-1 overflow-y-auto no-scrollbar pb-20">
                    <Outlet />
                </main>
            </div>
        </div>
    );
}
