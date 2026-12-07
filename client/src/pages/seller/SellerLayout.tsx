import { useEffect, useRef, useState } from "react";
import { Link, NavLink, Outlet } from "react-router-dom";
import {
    BarChart3Icon,
    ChevronDownIcon,
    HomeIcon,
    LogOutIcon,
    PackageSearchIcon,
    PlusIcon,
    SettingsIcon,
    ShoppingBagIcon,
    StoreIcon,
} from "lucide-react";
import NotificationBell from "../../components/NotificationBell";
import { useAppContext } from "../../context/AppContext";

export default function SellerLayout() {
    const { seller, user, axios, clearOtherRoleSessions, logoutSeller } = useAppContext();
    const [profileMenuOpen, setProfileMenuOpen] = useState(false);
    const profileRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        if (!user) return;
        clearOtherRoleSessions("seller");
        axios.get("/api/user/logout").catch(() => {});
    }, [user, axios, clearOtherRoleSessions]);

    const sellerLinkData = [
        { to: "/seller", label: "Dashboard", icon: BarChart3Icon },
        { to: "/seller/products/new", label: "Add Product", icon: PlusIcon },
        { to: "/seller/products", label: "Products", icon: PackageSearchIcon },
        { to: "/seller/orders", label: "Orders", icon: ShoppingBagIcon },
    ];

    useEffect(() => {
        const handleClickOutside = (e: MouseEvent) => {
            if (profileRef.current && !profileRef.current.contains(e.target as Node)) {
                setProfileMenuOpen(false);
            }
        };
        document.addEventListener("mousedown", handleClickOutside);
        return () => document.removeEventListener("mousedown", handleClickOutside);
    }, []);

    const displayName = seller?.name || "Seller";
    const displayEmail = seller?.email || "";
    const displayShop = seller?.shopName || "KisanKo Seller";

    return (
        <div className="min-h-screen lg:h-screen lg:overflow-hidden flex flex-col bg-app-cream">
            {/* Seller Top Bar */}
            <header className="bg-white border-b border-app-border sticky top-0 z-40 shrink-0">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
                    <Link to="/seller" className="flex items-center gap-2 shrink-0">
                        <StoreIcon className="size-6 text-app-green" />
                        <span className="text-xl font-bold tracking-tight text-app-green">
                            KisanKo
                        </span>
                        <span className="px-2 py-0.5 rounded-full bg-app-cream text-app-green text-[11px] font-semibold">
                            Seller
                        </span>
                    </Link>

                    <div className="flex items-center gap-3 sm:gap-4 shrink-0">
                        <Link
                            to="/"
                            className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-app-text-light hover:text-app-green hover:bg-app-cream/70 transition-colors"
                        >
                            <HomeIcon className="size-3.5" />
                            Storefront
                        </Link>

                        {/* Notification Bell near Profile */}
                        <NotificationBell role="seller" />

                        {/* Seller Profile Avatar & Dropdown */}
                        <div className="relative" ref={profileRef}>
                            <button
                                type="button"
                                onClick={() => setProfileMenuOpen((prev) => !prev)}
                                className="flex items-center gap-1.5"
                                aria-label="Seller account menu"
                            >
                                <div className="size-8 rounded-md bg-app-green text-white text-xs font-semibold flex-center">
                                    {displayName.charAt(0).toUpperCase()}
                                </div>
                                <ChevronDownIcon
                                    className={`size-3.5 text-app-text-light transition-transform ${
                                        profileMenuOpen ? "rotate-180" : ""
                                    }`}
                                />
                            </button>

                            {profileMenuOpen && (
                                <div className="absolute right-0 mt-2 w-56 bg-white rounded-xl shadow-lg border border-app-border py-1.5 z-50 animate-fade-in">
                                    <div className="px-4 py-2.5 border-b border-app-border">
                                        <p className="text-sm font-semibold text-app-text truncate">
                                            {displayName}
                                        </p>
                                        <p className="text-[11px] font-medium text-app-green/80 truncate">
                                            {displayShop}
                                        </p>
                                        {displayEmail && (
                                            <p className="text-xs text-app-text-light truncate mt-0.5">
                                                {displayEmail}
                                            </p>
                                        )}
                                    </div>
                                    <Link
                                        to="/seller/account"
                                        onClick={() => setProfileMenuOpen(false)}
                                        className="dropdown-link"
                                    >
                                        <SettingsIcon className="size-4" />
                                        Account Settings
                                    </Link>
                                    <Link
                                        to="/"
                                        onClick={() => setProfileMenuOpen(false)}
                                        className="dropdown-link"
                                    >
                                        <HomeIcon className="size-4" />
                                        View Storefront
                                    </Link>
                                    <div className="border-t border-app-border my-1" />
                                    <button
                                        type="button"
                                        onClick={() => {
                                            setProfileMenuOpen(false);
                                            logoutSeller();
                                        }}
                                        className="w-full dropdown-link text-app-error hover:bg-red-50 hover:text-app-error"
                                    >
                                        <LogOutIcon className="size-4" />
                                        Sign Out
                                    </button>
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            </header>

            <div className="flex-1 min-h-0 flex flex-col lg:flex-row gap-8 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 animate-fade-in">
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
                    </nav>
                </aside>
                <main className="flex-1 min-w-0 lg:overflow-y-auto no-scrollbar pb-20">
                    <Outlet />
                </main>
            </div>
        </div>
    );
}
