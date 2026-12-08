import { useEffect, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import {
    CalendarIcon,
    ChevronDownIcon,
    CrosshairIcon,
    EyeIcon,
    EyeOffIcon,
    Loader2Icon,
    LockIcon,
    LogOutIcon,
    MailIcon,
    MapPinIcon,
    PhoneIcon,
    ShieldCheckIcon,
    ShoppingBagIcon,
    StoreIcon,
    UserIcon,
} from "lucide-react";
import { MapContainer, Marker, TileLayer, useMap, useMapEvents } from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import toast from "react-hot-toast";
import Loading from "../../components/Loading";
import { sellerMapIcon } from "../../utils/mapIcons";
import { reverseGeocode } from "../../utils/reverseGeocode";
import { useAppContext } from "../../context/AppContext";

function ShopMapClickPicker({ onPick }: { onPick: (lat: number, lng: number) => void }) {
    useMapEvents({
        click(e) {
            onPick(Number(e.latlng.lat.toFixed(5)), Number(e.latlng.lng.toFixed(5)));
        },
    });
    return null;
}

function RecenterShopMap({ lat, lng }: { lat: number; lng: number }) {
    const map = useMap();

    useEffect(() => {
        const timer = window.setTimeout(() => {
            map.invalidateSize();
        }, 120);
        return () => window.clearTimeout(timer);
    }, [map]);

    useEffect(() => {
        map.setView([lat, lng], map.getZoom());
    }, [lat, lng, map]);

    return null;
}

type SellerSettingRowKey = "basic" | "shop" | "security";

const SellerAccountSettings = () => {
    const {
        isSeller,
        seller,
        fetchSeller,
        updateSellerProfile,
        changeSellerPassword,
        logoutSeller,
    } = useAppContext();

    const [searchParams] = useSearchParams();
    const rawSection = searchParams.get("section");
    const routeSection: SellerSettingRowKey | null =
        rawSection === "basic" || rawSection === "shop" || rawSection === "security"
            ? rawSection
            : null;
    const sectionKey = routeSection ?? "default";

    const [rowSelection, setRowSelection] = useState<{
        key: string;
        row: SellerSettingRowKey | null;
    }>({
        key: sectionKey,
        row: routeSection,
    });

    const openRow: SellerSettingRowKey | null =
        rowSelection.key === sectionKey ? rowSelection.row : routeSection;

    const setOpenRow = (next: SellerSettingRowKey | null) => {
        setRowSelection({ key: sectionKey, row: next });
    };

    // Basic info & shop form state
    const [name, setName] = useState(seller?.name || "");
    const [email, setEmail] = useState(seller?.email || "");
    const [phone, setPhone] = useState(seller?.phone || "");
    const [shopName, setShopName] = useState(seller?.shopName || "");
    const [shopAddress, setShopAddress] = useState(
        seller?.location?.address || "Lazimpat Road, Kathmandu 44600"
    );
    const [shopLat, setShopLat] = useState<number>(seller?.location?.lat ?? 27.7215);
    const [shopLng, setShopLng] = useState<number>(seller?.location?.lng ?? 85.3208);
    const [locatingShop, setLocatingShop] = useState(false);
    const [resolvingShopAddress, setResolvingShopAddress] = useState(false);
    const [savingProfile, setSavingProfile] = useState(false);
    const [savingShop, setSavingShop] = useState(false);
    const shopGeocodeAbortRef = useRef<AbortController | null>(null);

    // Password form state
    const [currentPassword, setCurrentPassword] = useState("");
    const [newPassword, setNewPassword] = useState("");
    const [confirmPassword, setConfirmPassword] = useState("");
    const [showCurrentPw, setShowCurrentPw] = useState(false);
    const [showNewPw, setShowNewPw] = useState(false);
    const [savingPassword, setSavingPassword] = useState(false);

    useEffect(() => {
        if (isSeller && !seller) {
            fetchSeller();
        }
    }, [isSeller, seller, fetchSeller]);

    useEffect(() => {
        return () => {
            shopGeocodeAbortRef.current?.abort();
        };
    }, []);

    if (!seller) {
        return <Loading />;
    }

    const toggleRow = (key: SellerSettingRowKey) => {
        const nextRow = openRow === key ? null : key;
        if (nextRow === "basic") {
            setName(seller.name || "");
            setShopName(seller.shopName || "");
            setEmail(seller.email || "");
            setPhone(seller.phone || "");
        }
        if (nextRow === "shop") {
            shopGeocodeAbortRef.current?.abort();
            setResolvingShopAddress(false);
            setShopName(seller.shopName || "");
            setShopAddress(seller.location?.address || "Lazimpat Road, Kathmandu 44600");
            setShopLat(seller.location?.lat ?? 27.7215);
            setShopLng(seller.location?.lng ?? 85.3208);
        } else if (openRow === "shop") {
            shopGeocodeAbortRef.current?.abort();
            setResolvingShopAddress(false);
        }
        setOpenRow(nextRow);
    };

    const handleResetBasicForm = () => {
        setName(seller.name || "");
        setShopName(seller.shopName || "");
        setEmail(seller.email || "");
        setPhone(seller.phone || "");
        setOpenRow(null);
    };

    const handleSaveBasicInfo = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!name.trim() || !email.trim()) {
            toast.error("Name and email are required");
            return;
        }
        setSavingProfile(true);
        try {
            const ok = await updateSellerProfile({
                name: name.trim(),
                shopName: shopName.trim(),
                email: email.trim(),
                phone: phone.trim(),
            });
            if (ok) {
                setOpenRow(null);
            }
        } finally {
            setSavingProfile(false);
        }
    };

    const handleShopMapPick = async (lat: number, lng: number) => {
        const roundedLat = Number(lat.toFixed(5));
        const roundedLng = Number(lng.toFixed(5));

        setShopLat(roundedLat);
        setShopLng(roundedLng);

        shopGeocodeAbortRef.current?.abort();
        const controller = new AbortController();
        shopGeocodeAbortRef.current = controller;
        setResolvingShopAddress(true);

        try {
            const resolved = await reverseGeocode(roundedLat, roundedLng, controller.signal);
            if (resolved.formattedAddress) {
                setShopAddress(resolved.formattedAddress);
                toast.success("Pickup address filled from map location", {
                    id: "seller-map-geocode",
                });
            }
        } catch (error) {
            if (error instanceof DOMException && error.name === "AbortError") {
                return;
            }
            toast.error("Could not auto-fill address for this pin. Please enter manually.", {
                id: "seller-map-geocode",
            });
        } finally {
            if (shopGeocodeAbortRef.current === controller) {
                setResolvingShopAddress(false);
            }
        }
    };

    const handleLocateShop = () => {
        if (!navigator.geolocation) {
            toast.error("Geolocation is not supported by your browser");
            return;
        }
        setLocatingShop(true);
        navigator.geolocation.getCurrentPosition(
            (pos) => {
                setLocatingShop(false);
                void handleShopMapPick(pos.coords.latitude, pos.coords.longitude);
            },
            () => {
                setLocatingShop(false);
                toast.error("Unable to access GPS. Click on the map to pin your store.");
            }
        );
    };

    const handleSaveShopInfo = async (e: React.FormEvent) => {
        e.preventDefault();
        setSavingShop(true);
        try {
            const ok = await updateSellerProfile({
                name: seller.name,
                shopName: shopName.trim(),
                email: seller.email,
                phone: seller.phone || "",
                location: {
                    address: shopAddress.trim() || "Lazimpat Road, Kathmandu 44600",
                    lat: shopLat,
                    lng: shopLng,
                },
            });
            if (ok) {
                setOpenRow(null);
            }
        } finally {
            setSavingShop(false);
        }
    };

    const handleSavePassword = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!currentPassword || !newPassword || !confirmPassword) {
            toast.error("Please fill in all password fields");
            return;
        }
        if (newPassword.length < 6) {
            toast.error("New password must be at least 6 characters");
            return;
        }
        if (newPassword !== confirmPassword) {
            toast.error("New passwords do not match");
            return;
        }
        setSavingPassword(true);
        try {
            const ok = await changeSellerPassword(currentPassword, newPassword);
            if (ok) {
                setCurrentPassword("");
                setNewPassword("");
                setConfirmPassword("");
                setOpenRow(null);
            }
        } finally {
            setSavingPassword(false);
        }
    };

    const memberSince = seller.createdAt
        ? new Date(seller.createdAt).toLocaleDateString("en-US", {
              month: "long",
              year: "numeric",
          })
        : null;

    return (
        <div className="max-w-4xl animate-fade-in">
            {/* Breadcrumb */}
            <nav className="flex items-center gap-2 text-xs text-app-text-light mb-5">
                <Link to="/seller" className="hover:text-app-green transition-colors">
                    <StoreIcon className="size-3.5" />
                </Link>
                <span>/</span>
                <span className="font-medium text-app-text">Account Settings</span>
            </nav>

            {/* Profile Header Card */}
            <div className="bg-white rounded-2xl border border-app-border p-5 sm:p-6 mb-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-center gap-4 min-w-0">
                    <div className="size-14 rounded-xl bg-app-green text-white text-xl font-bold flex-center shrink-0">
                        {seller.name.charAt(0).toUpperCase()}
                    </div>
                    <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                            <h1 className="text-xl sm:text-2xl font-bold text-app-green truncate">
                                Account Settings
                            </h1>
                            <span className="px-2 py-0.5 rounded-full bg-green-100 text-green-700 text-[11px] font-semibold">
                                {seller.isActive ? "Active Seller" : "Inactive"}
                            </span>
                        </div>
                        <p className="text-xs sm:text-sm text-app-text-light truncate mt-0.5">
                            {seller.name}
                            {seller.shopName ? ` · ${seller.shopName}` : ""} · {seller.email}
                            {seller.phone ? ` · ${seller.phone}` : ""}
                        </p>
                        {memberSince && (
                            <p className="inline-flex items-center gap-1.5 text-[11px] text-app-text-light mt-1">
                                <CalendarIcon className="size-3 text-app-orange" />
                                Seller since {memberSince}
                            </p>
                        )}
                    </div>
                </div>

                <Link
                    to="/seller/orders"
                    className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg border border-app-border hover:border-app-green text-xs font-semibold text-app-green bg-app-cream/40 hover:bg-app-cream transition-colors shrink-0"
                >
                    <ShoppingBagIcon className="size-3.5 text-app-orange" />
                    Manage Orders
                </Link>
            </div>

            {/* Row-by-Row Settings Panel */}
            <div className="bg-white rounded-2xl border border-app-border divide-y divide-app-border overflow-hidden">
                {/* ROW 1: Basic Information */}
                <section>
                    <button
                        type="button"
                        onClick={() => toggleRow("basic")}
                        className="w-full px-5 sm:px-6 py-5 flex items-start sm:items-center justify-between gap-4 text-left hover:bg-app-cream/35 transition-colors"
                    >
                        <div className="flex items-start sm:items-center gap-3.5 min-w-0 flex-1">
                            <div className="size-10 rounded-xl bg-app-cream flex-center shrink-0">
                                <UserIcon className="size-4.5 text-app-green" />
                            </div>
                            <div className="min-w-0 flex-1">
                                <h2 className="text-sm sm:text-base font-bold text-app-green">
                                    Basic Information
                                </h2>
                                <p className="text-xs text-app-text-light mt-0.5">
                                    Name, store name, phone number, and email address
                                </p>
                                <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-app-text">
                                    <span className="font-medium">{seller.name}</span>
                                    <span className="text-app-green font-medium">
                                        {seller.shopName ? seller.shopName : "No store name added"}
                                    </span>
                                    <span className="text-app-text-light">
                                        {seller.phone ? seller.phone : "No phone number added"}
                                    </span>
                                    <span className="text-app-text-light">{seller.email}</span>
                                </div>
                            </div>
                        </div>

                        <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-app-border text-xs font-semibold text-app-green bg-white shrink-0">
                            {openRow === "basic" ? "Close" : "Edit"}
                            <ChevronDownIcon
                                className={`size-3.5 transition-transform ${
                                    openRow === "basic" ? "rotate-180" : ""
                                }`}
                            />
                        </span>
                    </button>

                    {openRow === "basic" && (
                        <div className="px-5 sm:px-6 pb-6 pt-2 border-t border-app-border/60 bg-app-cream/20 animate-fade-in">
                            <form onSubmit={handleSaveBasicInfo} className="space-y-4 max-w-2xl pt-3">
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                    <div>
                                        <label className="block text-xs font-semibold text-app-text mb-1.5">
                                            Full Name
                                        </label>
                                        <div className="relative">
                                            <UserIcon className="size-4 text-app-text-light absolute left-3.5 top-1/2 -translate-y-1/2" />
                                            <input
                                                type="text"
                                                value={name}
                                                onChange={(e) => setName(e.target.value)}
                                                placeholder="Your full name"
                                                className="w-full pl-10 pr-3.5 py-2.5 rounded-lg bg-white border border-app-border text-sm focus:border-app-green"
                                            />
                                        </div>
                                    </div>

                                    <div>
                                        <label className="block text-xs font-semibold text-app-text mb-1.5">
                                            Store Name
                                        </label>
                                        <div className="relative">
                                            <StoreIcon className="size-4 text-app-text-light absolute left-3.5 top-1/2 -translate-y-1/2" />
                                            <input
                                                type="text"
                                                value={shopName}
                                                onChange={(e) => setShopName(e.target.value)}
                                                placeholder="e.g. Himalayan Fresh Farm"
                                                className="w-full pl-10 pr-3.5 py-2.5 rounded-lg bg-white border border-app-border text-sm focus:border-app-green"
                                            />
                                        </div>
                                    </div>

                                    <div>
                                        <label className="block text-xs font-semibold text-app-text mb-1.5">
                                            Phone Number
                                        </label>
                                        <div className="relative">
                                            <PhoneIcon className="size-4 text-app-text-light absolute left-3.5 top-1/2 -translate-y-1/2" />
                                            <input
                                                type="tel"
                                                value={phone}
                                                onChange={(e) => setPhone(e.target.value)}
                                                placeholder="+977 980-0000000"
                                                className="w-full pl-10 pr-3.5 py-2.5 rounded-lg bg-white border border-app-border text-sm focus:border-app-green"
                                            />
                                        </div>
                                    </div>

                                    <div>
                                        <label className="block text-xs font-semibold text-app-text mb-1.5">
                                            Email Address
                                        </label>
                                        <div className="relative">
                                            <MailIcon className="size-4 text-app-text-light absolute left-3.5 top-1/2 -translate-y-1/2" />
                                            <input
                                                type="email"
                                                value={email}
                                                onChange={(e) => setEmail(e.target.value)}
                                                placeholder="seller@kisanko.com"
                                                className="w-full pl-10 pr-3.5 py-2.5 rounded-lg bg-white border border-app-border text-sm focus:border-app-green"
                                            />
                                        </div>
                                    </div>
                                </div>

                                <div className="flex items-center gap-2.5 pt-1">
                                    <button
                                        type="submit"
                                        disabled={savingProfile}
                                        className="px-5 py-2 rounded-lg bg-app-green hover:bg-app-green-light text-white text-xs font-semibold transition-colors disabled:opacity-60"
                                    >
                                        {savingProfile ? "Saving..." : "Save Changes"}
                                    </button>
                                    <button
                                        type="button"
                                        onClick={handleResetBasicForm}
                                        className="px-4 py-2 rounded-lg bg-white border border-app-border hover:bg-app-cream text-xs font-medium text-app-text transition-colors"
                                    >
                                        Cancel
                                    </button>
                                </div>
                            </form>
                        </div>
                    )}
                </section>

                {/* ROW 2: Shop / Farm Information */}
                <section>
                    <button
                        type="button"
                        onClick={() => toggleRow("shop")}
                        className="w-full px-5 sm:px-6 py-5 flex items-start sm:items-center justify-between gap-4 text-left hover:bg-app-cream/35 transition-colors"
                    >
                        <div className="flex items-start sm:items-center gap-3.5 min-w-0 flex-1">
                            <div className="size-10 rounded-xl bg-app-cream flex-center shrink-0">
                                <StoreIcon className="size-4.5 text-app-orange" />
                            </div>
                            <div className="min-w-0 flex-1">
                                <div className="flex flex-wrap items-center gap-2">
                                    <h2 className="text-sm sm:text-base font-bold text-app-green">
                                        Shop &amp; Farm Details
                                    </h2>
                                    <span className="px-2 py-0.5 rounded-full bg-app-cream text-app-green text-[11px] font-semibold">
                                        Storefront Profile
                                    </span>
                                </div>
                                <p className="text-xs text-app-text-light mt-0.5">
                                    Update your shop name and pickup map location for delivery partners
                                </p>
                                <p className="mt-2 text-xs text-app-text truncate">
                                    {seller.shopName ? (
                                        <span className="font-medium">{seller.shopName}</span>
                                    ) : (
                                        <span className="text-app-text-light">
                                            No shop or farm name set yet
                                        </span>
                                    )}
                                    {seller.location?.address && (
                                        <span className="text-app-text-light">
                                            {" "}
                                            · {seller.location.address}
                                        </span>
                                    )}
                                </p>
                            </div>
                        </div>

                        <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-app-border text-xs font-semibold text-app-green bg-white shrink-0">
                            {openRow === "shop" ? "Close" : "Manage"}
                            <ChevronDownIcon
                                className={`size-3.5 transition-transform ${
                                    openRow === "shop" ? "rotate-180" : ""
                                }`}
                            />
                        </span>
                    </button>

                    {openRow === "shop" && (
                        <div className="px-5 sm:px-6 pb-6 pt-2 border-t border-app-border/60 bg-app-cream/20 animate-fade-in">
                            <form onSubmit={handleSaveShopInfo} className="space-y-4 max-w-2xl pt-3">
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                    <div>
                                        <label className="block text-xs font-semibold text-app-text mb-1.5">
                                            Shop / Farm Name
                                        </label>
                                        <div className="relative">
                                            <StoreIcon className="size-4 text-app-text-light absolute left-3.5 top-1/2 -translate-y-1/2" />
                                            <input
                                                type="text"
                                                value={shopName}
                                                onChange={(e) => setShopName(e.target.value)}
                                                placeholder="e.g. Himalayan Fresh Farm"
                                                className="w-full pl-10 pr-3.5 py-2.5 rounded-lg bg-white border border-app-border text-sm focus:border-app-green"
                                            />
                                        </div>
                                    </div>

                                    <div>
                                        <label className="block text-xs font-semibold text-app-text mb-1.5">
                                            Pickup Address
                                        </label>
                                        <div className="relative">
                                            <MapPinIcon className="size-4 text-app-text-light absolute left-3.5 top-1/2 -translate-y-1/2" />
                                            <input
                                                type="text"
                                                value={shopAddress}
                                                onChange={(e) => {
                                                    shopGeocodeAbortRef.current?.abort();
                                                    setResolvingShopAddress(false);
                                                    setShopAddress(e.target.value);
                                                }}
                                                placeholder="e.g. Lazimpat Road, Kathmandu"
                                                className="w-full pl-10 pr-3.5 py-2.5 rounded-lg bg-white border border-app-border text-sm focus:border-app-green"
                                            />
                                        </div>
                                    </div>
                                </div>

                                <div className="space-y-2">
                                    <div className="flex items-center justify-between gap-2">
                                        <span className="text-xs font-semibold text-app-text">
                                            Pin Pickup Location on Map
                                        </span>
                                        <button
                                            type="button"
                                            onClick={handleLocateShop}
                                            disabled={locatingShop}
                                            className="inline-flex items-center gap-1 text-xs font-medium text-app-orange hover:underline disabled:opacity-50 cursor-pointer"
                                        >
                                            <CrosshairIcon className="size-3.5" />
                                            {locatingShop ? "Locating..." : "Use Current Location"}
                                        </button>
                                    </div>

                                    <div className="h-56 rounded-xl overflow-hidden border border-app-border relative z-0">
                                        <MapContainer
                                            center={[shopLat, shopLng]}
                                            zoom={14}
                                            className="h-full w-full"
                                        >
                                            <TileLayer
                                                attribution="&copy; OpenStreetMap contributors"
                                                url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                                            />
                                            <RecenterShopMap lat={shopLat} lng={shopLng} />
                                            <ShopMapClickPicker
                                                onPick={(lat, lng) => {
                                                    void handleShopMapPick(lat, lng);
                                                }}
                                            />
                                            <Marker
                                                position={[shopLat, shopLng]}
                                                icon={sellerMapIcon(shopName || "Your Store")}
                                                draggable
                                                eventHandlers={{
                                                    dragend: (event) => {
                                                        const marker = event.target as L.Marker;
                                                        const pos = marker.getLatLng();
                                                        void handleShopMapPick(pos.lat, pos.lng);
                                                    },
                                                }}
                                            />
                                        </MapContainer>
                                    </div>

                                    <div className="flex items-center justify-between gap-2 text-[11px] text-app-text-light">
                                        <p>
                                            Selected store coordinates:{" "}
                                            <span className="font-mono text-app-text">
                                                {shopLat.toFixed(5)}, {shopLng.toFixed(5)}
                                            </span>
                                        </p>
                                        {resolvingShopAddress && (
                                            <span className="inline-flex items-center gap-1 text-app-green font-medium">
                                                <Loader2Icon className="size-3 animate-spin" />
                                                Updating address...
                                            </span>
                                        )}
                                    </div>
                                </div>

                                <div className="flex items-center gap-2.5 pt-1">
                                    <button
                                        type="submit"
                                        disabled={savingShop}
                                        className="px-5 py-2 rounded-lg bg-app-green hover:bg-app-green-light text-white text-xs font-semibold transition-colors disabled:opacity-60"
                                    >
                                        {savingShop ? "Saving..." : "Save Shop Details"}
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => {
                                            shopGeocodeAbortRef.current?.abort();
                                            setResolvingShopAddress(false);
                                            setShopName(seller.shopName || "");
                                            setShopAddress(
                                                seller.location?.address ||
                                                    "Lazimpat Road, Kathmandu 44600"
                                            );
                                            setShopLat(seller.location?.lat ?? 27.7215);
                                            setShopLng(seller.location?.lng ?? 85.3208);
                                            setOpenRow(null);
                                        }}
                                        className="px-4 py-2 rounded-lg bg-white border border-app-border hover:bg-app-cream text-xs font-medium text-app-text transition-colors"
                                    >
                                        Cancel
                                    </button>
                                </div>
                            </form>
                        </div>
                    )}
                </section>

                {/* ROW 3: Password & Security */}
                <section>
                    <button
                        type="button"
                        onClick={() => toggleRow("security")}
                        className="w-full px-5 sm:px-6 py-5 flex items-start sm:items-center justify-between gap-4 text-left hover:bg-app-cream/35 transition-colors"
                    >
                        <div className="flex items-start sm:items-center gap-3.5 min-w-0 flex-1">
                            <div className="size-10 rounded-xl bg-app-cream flex-center shrink-0">
                                <ShieldCheckIcon className="size-4.5 text-app-green" />
                            </div>
                            <div className="min-w-0 flex-1">
                                <h2 className="text-sm sm:text-base font-bold text-app-green">
                                    Password &amp; Security
                                </h2>
                                <p className="text-xs text-app-text-light mt-0.5">
                                    Change your password to keep your seller account protected
                                </p>
                                <p className="mt-2 text-xs text-app-text-light tracking-widest">
                                    ••••••••••••
                                </p>
                            </div>
                        </div>

                        <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-app-border text-xs font-semibold text-app-green bg-white shrink-0">
                            {openRow === "security" ? "Close" : "Change"}
                            <ChevronDownIcon
                                className={`size-3.5 transition-transform ${
                                    openRow === "security" ? "rotate-180" : ""
                                }`}
                            />
                        </span>
                    </button>

                    {openRow === "security" && (
                        <div className="px-5 sm:px-6 pb-6 pt-2 border-t border-app-border/60 bg-app-cream/20 animate-fade-in">
                            <form onSubmit={handleSavePassword} className="space-y-4 max-w-xl pt-3">
                                <div>
                                    <label className="block text-xs font-semibold text-app-text mb-1.5">
                                        Current Password
                                    </label>
                                    <div className="relative">
                                        <LockIcon className="size-4 text-app-text-light absolute left-3.5 top-1/2 -translate-y-1/2" />
                                        <input
                                            type={showCurrentPw ? "text" : "password"}
                                            value={currentPassword}
                                            onChange={(e) => setCurrentPassword(e.target.value)}
                                            placeholder="Enter current password"
                                            className="w-full pl-10 pr-10 py-2.5 rounded-lg bg-white border border-app-border text-sm focus:border-app-green"
                                        />
                                        <button
                                            type="button"
                                            onClick={() => setShowCurrentPw((p) => !p)}
                                            aria-label="Toggle current password visibility"
                                            className="absolute right-3 top-1/2 -translate-y-1/2 text-app-text-light hover:text-app-text"
                                        >
                                            {showCurrentPw ? (
                                                <EyeOffIcon className="size-4" />
                                            ) : (
                                                <EyeIcon className="size-4" />
                                            )}
                                        </button>
                                    </div>
                                </div>

                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                    <div>
                                        <label className="block text-xs font-semibold text-app-text mb-1.5">
                                            New Password
                                        </label>
                                        <div className="relative">
                                            <LockIcon className="size-4 text-app-text-light absolute left-3.5 top-1/2 -translate-y-1/2" />
                                            <input
                                                type={showNewPw ? "text" : "password"}
                                                value={newPassword}
                                                onChange={(e) => setNewPassword(e.target.value)}
                                                placeholder="At least 6 characters"
                                                className="w-full pl-10 pr-10 py-2.5 rounded-lg bg-white border border-app-border text-sm focus:border-app-green"
                                            />
                                            <button
                                                type="button"
                                                onClick={() => setShowNewPw((p) => !p)}
                                                aria-label="Toggle new password visibility"
                                                className="absolute right-3 top-1/2 -translate-y-1/2 text-app-text-light hover:text-app-text"
                                            >
                                                {showNewPw ? (
                                                    <EyeOffIcon className="size-4" />
                                                ) : (
                                                    <EyeIcon className="size-4" />
                                                )}
                                            </button>
                                        </div>
                                    </div>

                                    <div>
                                        <label className="block text-xs font-semibold text-app-text mb-1.5">
                                            Confirm New Password
                                        </label>
                                        <div className="relative">
                                            <LockIcon className="size-4 text-app-text-light absolute left-3.5 top-1/2 -translate-y-1/2" />
                                            <input
                                                type={showNewPw ? "text" : "password"}
                                                value={confirmPassword}
                                                onChange={(e) => setConfirmPassword(e.target.value)}
                                                placeholder="Re-enter new password"
                                                className="w-full pl-10 pr-3.5 py-2.5 rounded-lg bg-white border border-app-border text-sm focus:border-app-green"
                                            />
                                        </div>
                                    </div>
                                </div>

                                <div className="flex items-center gap-2.5 pt-1">
                                    <button
                                        type="submit"
                                        disabled={savingPassword}
                                        className="px-5 py-2 rounded-lg bg-app-green hover:bg-app-green-light text-white text-xs font-semibold transition-colors disabled:opacity-60"
                                    >
                                        {savingPassword ? "Updating..." : "Update Password"}
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => {
                                            setCurrentPassword("");
                                            setNewPassword("");
                                            setConfirmPassword("");
                                            setOpenRow(null);
                                        }}
                                        className="px-4 py-2 rounded-lg bg-white border border-app-border hover:bg-app-cream text-xs font-medium text-app-text transition-colors"
                                    >
                                        Cancel
                                    </button>
                                </div>
                            </form>
                        </div>
                    )}
                </section>

                {/* ROW 4: Session & Sign Out */}
                <section className="px-5 sm:px-6 py-5 flex flex-wrap items-center justify-between gap-4">
                    <div className="flex items-center gap-3.5">
                        <div className="size-10 rounded-xl bg-red-50 flex-center shrink-0">
                            <LogOutIcon className="size-4.5 text-app-error" />
                        </div>
                        <div>
                            <h2 className="text-sm sm:text-base font-bold text-app-green">
                                Session &amp; Sign Out
                            </h2>
                            <p className="text-xs text-app-text-light mt-0.5">
                                Sign out of your KisanKo seller account on this device
                            </p>
                        </div>
                    </div>

                    <button
                        type="button"
                        onClick={() => logoutSeller()}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-red-200 bg-red-50 hover:bg-red-100 text-xs font-semibold text-app-error transition-colors"
                    >
                        <LogOutIcon className="size-3.5" />
                        Sign Out
                    </button>
                </section>
            </div>
        </div>
    );
};

export default SellerAccountSettings;
