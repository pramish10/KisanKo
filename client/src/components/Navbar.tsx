import { useState, useRef, useEffect } from "react";
import { Link, NavLink, useLocation, useNavigate } from "react-router-dom";
import {
    BikeIcon,
    SearchIcon,
    ShoppingCartIcon,
    MenuIcon,
    XIcon,
    TruckIcon,
    ZapIcon,
    PackageIcon,
    MapPinIcon,
    LogOutIcon,
    ChevronDownIcon,
    StoreIcon,
    ShieldCheckIcon,
} from "lucide-react";
import { useAppContext } from "../context/AppContext";

const navLinks = [
    { label: "Home", to: "/" },
    { label: "Products", to: "/products" },
    { label: "Deals", to: "/deals" },
];

const Navbar = () => {
    const { user, logoutUser, cartCount, setCartOpen, searchQuery, setSearchQuery } =
        useAppContext();
    const [showBanner, setShowBanner] = useState(true);
    const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
    const [profileMenuOpen, setProfileMenuOpen] = useState(false);
    const profileRef = useRef<HTMLDivElement>(null);
    const navigate = useNavigate();
    const { pathname } = useLocation();
    const isPanelRoute =
        pathname.startsWith("/admin") ||
        pathname.startsWith("/seller") ||
        pathname.startsWith("/delivery");
    const showCart = Boolean(user) && !isPanelRoute;

    useEffect(() => {
        const handleClickOutside = (e: MouseEvent) => {
            if (profileRef.current && !profileRef.current.contains(e.target as Node)) {
                setProfileMenuOpen(false);
            }
        };
        document.addEventListener("mousedown", handleClickOutside);
        return () => document.removeEventListener("mousedown", handleClickOutside);
    }, []);

    const handleSearch = (e: React.FormEvent) => {
        e.preventDefault();
        const trimmed = searchQuery.trim();
        if (trimmed) {
            navigate(`/search?q=${encodeURIComponent(trimmed)}`);
            setMobileMenuOpen(false);
        } else {
            navigate("/products");
        }
    };

    return (
        <header className="sticky top-0 z-40">
            {/* Top Announcement Banner */}
            {showBanner && (
                <div className="bg-app-green text-white text-xs py-2.5 px-10 relative">
                    <div className="max-w-7xl mx-auto flex items-center justify-center gap-3 flex-wrap text-center">
                        <span className="inline-flex items-center gap-1.5 font-medium">
                            <TruckIcon className="size-3.5 text-app-orange shrink-0" />
                            Free delivery on orders above NPR 500
                        </span>
                        <span className="hidden sm:inline text-white/30">|</span>
                        <span className="hidden sm:inline-flex items-center gap-1.5 font-medium">
                            <ZapIcon className="size-3.5 text-app-orange shrink-0" />
                            Farm-fresh produce delivered daily
                        </span>
                    </div>
                    <button
                        type="button"
                        onClick={() => setShowBanner(false)}
                        aria-label="Close announcement"
                        className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-white/70 hover:text-white transition-colors"
                    >
                        <XIcon className="size-3.5" />
                    </button>
                </div>
            )}

            {/* Main Navigation Bar */}
            <nav className="bg-white border-b border-app-border">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-6">
                    {/* Logo */}
                    <Link to="/" className="flex items-center gap-2 shrink-0">
                        <BikeIcon className="size-6 text-app-green" />
                        <span className="text-xl font-bold tracking-tight text-app-green">
                            KisanKo
                        </span>
                    </Link>

                    {/* Desktop-Only Menu Items + Search Bar */}
                    <div className="hidden md:flex items-center gap-7 flex-1 justify-end max-w-2xl">
                        <div className="flex items-center gap-6 shrink-0">
                            {navLinks.map((item) => (
                                <NavLink
                                    key={item.to}
                                    to={item.to}
                                    end={item.to === "/"}
                                    className={({ isActive }) =>
                                        `text-sm font-medium transition-colors ${
                                            isActive
                                                ? "text-app-green font-semibold"
                                                : "text-app-text-light hover:text-app-green"
                                        }`
                                    }
                                >
                                    {item.label}
                                </NavLink>
                            ))}
                        </div>

                        {/* Search Bar */}
                        <form onSubmit={handleSearch} className="relative flex-1 max-w-sm">
                            <SearchIcon className="size-4 text-app-text-light absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                            <input
                                type="text"
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                placeholder="Search for groceries..."
                                className="w-full pl-10 pr-4 py-2 rounded-lg bg-app-cream-dark/65 border border-transparent focus:border-app-green/40 focus:bg-white text-sm text-app-text placeholder:text-app-text-light transition-colors"
                            />
                        </form>
                    </div>

                    {/* Right Actions: Cart & User */}
                    <div className="flex items-center gap-4 shrink-0">
                        {/* Cart Icon Button */}
                        {showCart && (
                            <button
                                type="button"
                                onClick={() => setCartOpen(true)}
                                aria-label="Open cart"
                                className="relative p-1.5 text-app-text hover:text-app-green transition-colors"
                            >
                                <ShoppingCartIcon className="size-5" />
                                {cartCount > 0 && (
                                    <span className="absolute -top-1 -right-1.5 min-w-4.5 h-4.5 px-1 rounded-sm bg-app-orange text-white text-[10px] font-bold flex-center">
                                        {cartCount}
                                    </span>
                                )}
                            </button>
                        )}

                        {/* User Profile Avatar / Sign In */}
                        {user ? (
                            <div className="relative" ref={profileRef}>
                                <button
                                    type="button"
                                    onClick={() => setProfileMenuOpen((prev) => !prev)}
                                    className="flex items-center gap-1.5"
                                    aria-label="Account menu"
                                >
                                    <div className="size-8 rounded-md bg-app-green text-white text-xs font-semibold flex-center">
                                        {user.name.charAt(0).toUpperCase()}
                                    </div>
                                    <ChevronDownIcon
                                        className={`size-3.5 text-app-text-light transition-transform ${
                                            profileMenuOpen ? "rotate-180" : ""
                                        }`}
                                    />
                                </button>

                                {profileMenuOpen && (
                                    <div className="absolute right-0 mt-2 w-52 bg-white rounded-xl shadow-lg border border-app-border py-1.5 z-50 animate-fade-in">
                                        <div className="px-4 py-2.5 border-b border-app-border">
                                            <p className="text-sm font-semibold text-app-text truncate">
                                                {user.name}
                                            </p>
                                            <p className="text-xs text-app-text-light truncate">
                                                {user.email}
                                            </p>
                                        </div>
                                        <Link
                                            to="/orders"
                                            onClick={() => setProfileMenuOpen(false)}
                                            className="dropdown-link"
                                        >
                                            <PackageIcon className="size-4" />
                                            My Orders
                                        </Link>
                                        <Link
                                            to="/addresses"
                                            onClick={() => setProfileMenuOpen(false)}
                                            className="dropdown-link"
                                        >
                                            <MapPinIcon className="size-4" />
                                            Addresses
                                        </Link>
                                        <Link
                                            to="/seller"
                                            onClick={() => setProfileMenuOpen(false)}
                                            className="dropdown-link"
                                        >
                                            <StoreIcon className="size-4" />
                                            Seller Panel
                                        </Link>
                                        <Link
                                            to="/admin"
                                            onClick={() => setProfileMenuOpen(false)}
                                            className="dropdown-link"
                                        >
                                            <ShieldCheckIcon className="size-4" />
                                            Admin Panel
                                        </Link>
                                        <div className="border-t border-app-border my-1" />
                                        <button
                                            type="button"
                                            onClick={() => {
                                                logoutUser();
                                                setProfileMenuOpen(false);
                                            }}
                                            className="w-full dropdown-link text-app-error hover:bg-red-50 hover:text-app-error"
                                        >
                                            <LogOutIcon className="size-4" />
                                            Sign Out
                                        </button>
                                    </div>
                                )}
                            </div>
                        ) : (
                            <Link
                                to="/login"
                                className="px-4 py-2 rounded-lg bg-app-green hover:bg-app-green-light text-white text-sm font-medium transition-colors"
                            >
                                Sign In
                            </Link>
                        )}

                        {/* Mobile Menu Toggle */}
                        <button
                            type="button"
                            onClick={() => setMobileMenuOpen((prev) => !prev)}
                            aria-label="Toggle menu"
                            className="md:hidden p-1.5 rounded-lg border border-app-border text-app-green"
                        >
                            {mobileMenuOpen ? (
                                <XIcon className="size-5" />
                            ) : (
                                <MenuIcon className="size-5" />
                            )}
                        </button>
                    </div>
                </div>

                {/* Mobile Drawer */}
                {mobileMenuOpen && (
                    <div className="md:hidden bg-white border-t border-app-border px-4 py-4 space-y-3 animate-fade-in">
                        <form onSubmit={handleSearch} className="relative">
                            <SearchIcon className="size-4 text-app-text-light absolute left-3.5 top-1/2 -translate-y-1/2" />
                            <input
                                type="text"
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                placeholder="Search for groceries..."
                                className="w-full pl-10 pr-4 py-2.5 rounded-lg bg-app-cream-dark/65 text-sm"
                            />
                        </form>
                        <div className="flex flex-col gap-1">
                            {navLinks.map((item) => (
                                <NavLink
                                    key={item.to}
                                    to={item.to}
                                    end={item.to === "/"}
                                    onClick={() => setMobileMenuOpen(false)}
                                    className={({ isActive }) =>
                                        `px-3 py-2 rounded-lg text-sm font-medium ${
                                            isActive
                                                ? "bg-app-green text-white"
                                                : "text-app-text hover:bg-app-cream"
                                        }`
                                    }
                                >
                                    {item.label}
                                </NavLink>
                            ))}
                            {user && (
                                <Link
                                    to="/orders"
                                    onClick={() => setMobileMenuOpen(false)}
                                    className="px-3 py-2 rounded-lg text-sm font-medium text-app-text hover:bg-app-cream"
                                >
                                    My Orders
                                </Link>
                            )}
                        </div>
                    </div>
                )}
            </nav>
        </header>
    );
};

export default Navbar;
