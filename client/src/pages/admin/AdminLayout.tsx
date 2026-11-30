import { NavLink, Outlet } from "react-router-dom";
import {
    BarChart3Icon,
    LogOutIcon,
    ShieldCheckIcon,
    StoreIcon,
    TruckIcon,
    UsersIcon,
} from "lucide-react";
import toast from "react-hot-toast";
import Navbar from "../../components/Navbar";
import { useAppContext } from "../../context/AppContext";

export default function AdminLayout() {
    const { axios, navigate, setIsAdmin } = useAppContext();

    const adminLinks = [
        { to: "/admin", label: "Overview", icon: BarChart3Icon },
        { to: "/admin/users", label: "Users", icon: UsersIcon },
        { to: "/admin/sellers", label: "Sellers", icon: StoreIcon },
        { to: "/admin/delivery-partners", label: "Delivery Partners", icon: TruckIcon },
    ];

    const logout = async () => {
        try {
            const { data } = await axios.get("/api/admin/logout");
            if (data.success) {
                toast.success(data.message);
                setIsAdmin(false);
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
        <div className="h-screen overflow-hidden flex flex-col">
            <div className="max-lg:hidden">
                <Navbar />
            </div>
            <div className="flex-1 min-h-0 flex flex-col lg:flex-row gap-8 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 animate-fade-in">
                {/* Admin Sidebar */}
                <aside className="w-full lg:w-64 shrink-0 h-fit bg-white rounded-2xl p-4 border border-app-border">
                    <div className="pb-4 mb-4 border-b border-app-border">
                        <h2 className="text-lg font-semibold text-app-green flex items-center gap-2 px-2">
                            <ShieldCheckIcon className="size-5 text-app-green" /> Admin Panel
                        </h2>
                    </div>
                    <nav className="flex flex-col gap-1.5">
                        {adminLinks.map((link) => (
                            <NavLink
                                key={link.to}
                                to={link.to}
                                end={link.to === "/admin"}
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
                <main className="flex-1 min-w-0 overflow-y-auto no-scrollbar pb-20">
                    <Outlet />
                </main>
            </div>
        </div>
    );
}
