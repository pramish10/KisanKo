import { useEffect, useRef, useState } from "react";
import { Link, NavLink, Outlet } from "react-router-dom";
import {
    ChevronDownIcon,
    LogOutIcon,
    PackageIcon,
    SettingsIcon,
    TruckIcon,
} from "lucide-react";
import NotificationBell from "../../components/NotificationBell";
import { useAppContext } from "../../context/AppContext";

export default function DeliveryLayout() {
    const { deliveryPartner, logoutDelivery } = useAppContext();
    const [profileMenuOpen, setProfileMenuOpen] = useState(false);
    const profileRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        const handleClickOutside = (e: MouseEvent) => {
            if (profileRef.current && !profileRef.current.contains(e.target as Node)) {
                setProfileMenuOpen(false);
            }
        };
        document.addEventListener("mousedown", handleClickOutside);
        return () => document.removeEventListener("mousedown", handleClickOutside);
    }, []);

    const displayName = deliveryPartner?.name || "Delivery Partner";
    const displayEmail = deliveryPartner?.email || "";
    const isPartnerAvailable = deliveryPartner?.isAvailable !== false;
    const vehicleLabel = deliveryPartner?.vehicleType
        ? deliveryPartner.vehicleType.charAt(0).toUpperCase() +
          deliveryPartner.vehicleType.slice(1)
        : "Bike";

    return (
        <div className="min-h-screen bg-app-cream">
            {/* Top Bar */}
            <header className="bg-white border-b border-app-border sticky top-0 z-40">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
                    <div className="flex items-center gap-6">
                        <Link to="/delivery" className="flex items-center gap-2 shrink-0">
                            <TruckIcon className="size-6 text-app-green" />
                            <span className="text-xl font-bold tracking-tight text-app-green">
                                KisanKo
                            </span>
                            <span className="px-2 py-0.5 rounded-full bg-app-cream text-app-green text-[11px] font-semibold">
                                Delivery
                            </span>
                        </Link>

                        <nav className="hidden sm:flex items-center gap-5">
                            <NavLink
                                to="/delivery"
                                end
                                className={({ isActive }) =>
                                    `text-sm font-medium transition-colors ${
                                        isActive
                                            ? "text-app-green font-semibold"
                                            : "text-app-text-light hover:text-app-green"
                                    }`
                                }
                            >
                                Deliveries
                            </NavLink>
                            <NavLink
                                to="/delivery/account"
                                className={({ isActive }) =>
                                    `text-sm font-medium transition-colors ${
                                        isActive
                                            ? "text-app-green font-semibold"
                                            : "text-app-text-light hover:text-app-green"
                                    }`
                                }
                            >
                                Account Settings
                            </NavLink>
                        </nav>
                    </div>

                    <div className="flex items-center gap-3 sm:gap-4 shrink-0">
                        <span
                            className={`hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold border ${
                                isPartnerAvailable
                                    ? "bg-green-50 text-green-700 border-green-200"
                                    : "bg-zinc-100 text-zinc-600 border-zinc-200"
                            }`}
                        >
                            <span
                                className={`size-2 rounded-full ${
                                    isPartnerAvailable ? "bg-green-500 animate-pulse" : "bg-zinc-400"
                                }`}
                            />
                            {isPartnerAvailable ? "Active" : "Inactive"}
                        </span>

                        {/* Notification Bell near Profile */}
                        <NotificationBell role="delivery" />

                        {/* Delivery Partner Profile Avatar & Dropdown */}
                        <div className="relative" ref={profileRef}>
                            <button
                                type="button"
                                onClick={() => setProfileMenuOpen((prev) => !prev)}
                                className="flex items-center gap-1.5"
                                aria-label="Delivery account menu"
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
                                        {displayEmail && (
                                            <p className="text-xs text-app-text-light truncate">
                                                {displayEmail}
                                            </p>
                                        )}
                                        <span className="inline-block mt-1 px-2 py-0.5 rounded-full bg-app-cream text-app-green text-[10px] font-semibold">
                                            {vehicleLabel} Partner
                                        </span>
                                    </div>
                                    <Link
                                        to="/delivery/account"
                                        onClick={() => setProfileMenuOpen(false)}
                                        className="dropdown-link"
                                    >
                                        <SettingsIcon className="size-4" />
                                        Account Settings
                                    </Link>
                                    <Link
                                        to="/delivery"
                                        onClick={() => setProfileMenuOpen(false)}
                                        className="dropdown-link"
                                    >
                                        <PackageIcon className="size-4" />
                                        Deliveries
                                    </Link>
                                    <div className="border-t border-app-border my-1" />
                                    <button
                                        type="button"
                                        onClick={() => {
                                            setProfileMenuOpen(false);
                                            logoutDelivery();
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

            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 flex flex-col lg:flex-row gap-6">
                <main className="flex-1 min-w-0">
                    <Outlet />
                </main>
            </div>
        </div>
    );
}
