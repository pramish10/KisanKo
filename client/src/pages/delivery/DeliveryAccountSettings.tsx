import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import {
    BikeIcon,
    CalendarIcon,
    CarIcon,
    ChevronDownIcon,
    EyeIcon,
    EyeOffIcon,
    LockIcon,
    LogOutIcon,
    MailIcon,
    PackageIcon,
    PhoneIcon,
    ShieldCheckIcon,
    TruckIcon,
    UserIcon,
} from "lucide-react";
import toast from "react-hot-toast";
import Loading from "../../components/Loading";
import { useAppContext } from "../../context/AppContext";

type DeliverySettingRowKey = "basic" | "vehicle" | "security";
type VehicleOption = "bike" | "scooter" | "car";

const VEHICLE_OPTIONS: { value: VehicleOption; label: string; description: string }[] = [
    { value: "bike", label: "Bike", description: "Fast urban deliveries" },
    { value: "scooter", label: "Scooter", description: "Flexible neighborhood routes" },
    { value: "car", label: "Car", description: "Large & bulk grocery orders" },
];

const DeliveryAccountSettings = () => {
    const {
        isDelivery,
        deliveryPartner,
        fetchDeliveryPartner,
        updateDeliveryProfile,
        changeDeliveryPassword,
        logoutDelivery,
    } = useAppContext();

    const [searchParams] = useSearchParams();
    const rawSection = searchParams.get("section");
    const routeSection: DeliverySettingRowKey | null =
        rawSection === "basic" || rawSection === "vehicle" || rawSection === "security"
            ? rawSection
            : null;
    const sectionKey = routeSection ?? "default";

    const [rowSelection, setRowSelection] = useState<{
        key: string;
        row: DeliverySettingRowKey | null;
    }>({
        key: sectionKey,
        row: routeSection,
    });

    const openRow: DeliverySettingRowKey | null =
        rowSelection.key === sectionKey ? rowSelection.row : routeSection;

    const setOpenRow = (next: DeliverySettingRowKey | null) => {
        setRowSelection({ key: sectionKey, row: next });
    };

    // Basic info & vehicle form state
    const [name, setName] = useState(deliveryPartner?.name || "");
    const [email, setEmail] = useState(deliveryPartner?.email || "");
    const [phone, setPhone] = useState(deliveryPartner?.phone || "");
    const [vehicleType, setVehicleType] = useState<VehicleOption>(
        deliveryPartner?.vehicleType || "bike"
    );
    const [savingProfile, setSavingProfile] = useState(false);
    const [savingVehicle, setSavingVehicle] = useState(false);

    // Password form state
    const [currentPassword, setCurrentPassword] = useState("");
    const [newPassword, setNewPassword] = useState("");
    const [confirmPassword, setConfirmPassword] = useState("");
    const [showCurrentPw, setShowCurrentPw] = useState(false);
    const [showNewPw, setShowNewPw] = useState(false);
    const [savingPassword, setSavingPassword] = useState(false);

    useEffect(() => {
        if (isDelivery && !deliveryPartner) {
            fetchDeliveryPartner();
        }
    }, [isDelivery, deliveryPartner, fetchDeliveryPartner]);

    if (!deliveryPartner) {
        return <Loading />;
    }

    const toggleRow = (key: DeliverySettingRowKey) => {
        const nextRow = openRow === key ? null : key;
        if (nextRow === "basic") {
            setName(deliveryPartner.name || "");
            setEmail(deliveryPartner.email || "");
            setPhone(deliveryPartner.phone || "");
        }
        if (nextRow === "vehicle") {
            setVehicleType(deliveryPartner.vehicleType || "bike");
        }
        setOpenRow(nextRow);
    };

    const handleResetBasicForm = () => {
        setName(deliveryPartner.name || "");
        setEmail(deliveryPartner.email || "");
        setPhone(deliveryPartner.phone || "");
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
            const ok = await updateDeliveryProfile({
                name: name.trim(),
                email: email.trim(),
                phone: phone.trim(),
                vehicleType: deliveryPartner.vehicleType || "bike",
            });
            if (ok) {
                setOpenRow(null);
            }
        } finally {
            setSavingProfile(false);
        }
    };

    const handleSaveVehicle = async (e: React.FormEvent) => {
        e.preventDefault();
        setSavingVehicle(true);
        try {
            const ok = await updateDeliveryProfile({
                name: deliveryPartner.name,
                email: deliveryPartner.email,
                phone: deliveryPartner.phone || "",
                vehicleType,
            });
            if (ok) {
                setOpenRow(null);
            }
        } finally {
            setSavingVehicle(false);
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
            const ok = await changeDeliveryPassword(currentPassword, newPassword);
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

    const memberSince = deliveryPartner.createdAt
        ? new Date(deliveryPartner.createdAt).toLocaleDateString("en-US", {
              month: "long",
              year: "numeric",
          })
        : null;

    const vehicleLabel =
        deliveryPartner.vehicleType.charAt(0).toUpperCase() +
        deliveryPartner.vehicleType.slice(1);

    return (
        <div className="max-w-4xl mx-auto py-2 pb-12 animate-fade-in">
            {/* Breadcrumb */}
            <nav className="flex items-center gap-2 text-xs text-app-text-light mb-5">
                <Link to="/delivery" className="hover:text-app-green transition-colors">
                    <TruckIcon className="size-3.5" />
                </Link>
                <span>/</span>
                <span className="font-medium text-app-text">Account Settings</span>
            </nav>

            {/* Profile Header Card */}
            <div className="bg-white rounded-2xl border border-app-border p-5 sm:p-6 mb-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-center gap-4 min-w-0">
                    <div className="size-14 rounded-xl bg-app-green text-white text-xl font-bold flex-center shrink-0">
                        {deliveryPartner.name.charAt(0).toUpperCase()}
                    </div>
                    <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                            <h1 className="text-xl sm:text-2xl font-bold text-app-green truncate">
                                Account Settings
                            </h1>
                            <span className="px-2 py-0.5 rounded-full bg-green-100 text-green-700 text-[11px] font-semibold">
                                {deliveryPartner.isActive ? "Active Partner" : "Inactive"}
                            </span>
                        </div>
                        <p className="text-xs sm:text-sm text-app-text-light truncate mt-0.5">
                            {deliveryPartner.name} · {deliveryPartner.email}
                        </p>
                        {memberSince && (
                            <p className="inline-flex items-center gap-1.5 text-[11px] text-app-text-light mt-1">
                                <CalendarIcon className="size-3 text-app-orange" />
                                Partner since {memberSince}
                            </p>
                        )}
                    </div>
                </div>

                <Link
                    to="/delivery"
                    className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg border border-app-border hover:border-app-green text-xs font-semibold text-app-green bg-app-cream/40 hover:bg-app-cream transition-colors shrink-0"
                >
                    <PackageIcon className="size-3.5 text-app-orange" />
                    Active Deliveries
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
                                    Name, email address, and phone number
                                </p>
                                <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-app-text">
                                    <span className="font-medium">{deliveryPartner.name}</span>
                                    <span className="text-app-text-light">
                                        {deliveryPartner.email}
                                    </span>
                                    <span className="text-app-text-light">
                                        {deliveryPartner.phone
                                            ? deliveryPartner.phone
                                            : "No phone number added"}
                                    </span>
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
                                            placeholder="rider@kisanko.com"
                                            className="w-full pl-10 pr-3.5 py-2.5 rounded-lg bg-white border border-app-border text-sm focus:border-app-green"
                                        />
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

                {/* ROW 2: Vehicle & Delivery Profile */}
                <section>
                    <button
                        type="button"
                        onClick={() => toggleRow("vehicle")}
                        className="w-full px-5 sm:px-6 py-5 flex items-start sm:items-center justify-between gap-4 text-left hover:bg-app-cream/35 transition-colors"
                    >
                        <div className="flex items-start sm:items-center gap-3.5 min-w-0 flex-1">
                            <div className="size-10 rounded-xl bg-app-cream flex-center shrink-0">
                                {deliveryPartner.vehicleType === "car" ? (
                                    <CarIcon className="size-4.5 text-app-orange" />
                                ) : (
                                    <BikeIcon className="size-4.5 text-app-orange" />
                                )}
                            </div>
                            <div className="min-w-0 flex-1">
                                <div className="flex flex-wrap items-center gap-2">
                                    <h2 className="text-sm sm:text-base font-bold text-app-green">
                                        Vehicle &amp; Delivery Profile
                                    </h2>
                                    <span className="px-2 py-0.5 rounded-full bg-app-cream text-app-green text-[11px] font-semibold">
                                        {vehicleLabel}
                                    </span>
                                </div>
                                <p className="text-xs text-app-text-light mt-0.5">
                                    Choose the vehicle type you use for KisanKo deliveries
                                </p>
                                <p className="mt-2 text-xs text-app-text">
                                    Active vehicle:{" "}
                                    <span className="font-semibold text-app-green">
                                        {vehicleLabel}
                                    </span>
                                </p>
                            </div>
                        </div>

                        <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-app-border text-xs font-semibold text-app-green bg-white shrink-0">
                            {openRow === "vehicle" ? "Close" : "Manage"}
                            <ChevronDownIcon
                                className={`size-3.5 transition-transform ${
                                    openRow === "vehicle" ? "rotate-180" : ""
                                }`}
                            />
                        </span>
                    </button>

                    {openRow === "vehicle" && (
                        <div className="px-5 sm:px-6 pb-6 pt-2 border-t border-app-border/60 bg-app-cream/20 animate-fade-in">
                            <form onSubmit={handleSaveVehicle} className="space-y-4 max-w-2xl pt-3">
                                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                                    {VEHICLE_OPTIONS.map((option) => {
                                        const selected = vehicleType === option.value;
                                        return (
                                            <button
                                                key={option.value}
                                                type="button"
                                                onClick={() => setVehicleType(option.value)}
                                                className={`p-3.5 rounded-xl border text-left transition-all ${
                                                    selected
                                                        ? "border-app-green bg-white ring-2 ring-app-green/15"
                                                        : "border-app-border bg-white/80 hover:border-app-green/40"
                                                }`}
                                            >
                                                <div className="flex items-center justify-between gap-2 mb-1.5">
                                                    <span className="text-sm font-semibold text-app-green">
                                                        {option.label}
                                                    </span>
                                                    {option.value === "car" ? (
                                                        <CarIcon
                                                            className={`size-4 ${
                                                                selected
                                                                    ? "text-app-orange"
                                                                    : "text-app-text-light"
                                                            }`}
                                                        />
                                                    ) : (
                                                        <BikeIcon
                                                            className={`size-4 ${
                                                                selected
                                                                    ? "text-app-orange"
                                                                    : "text-app-text-light"
                                                            }`}
                                                        />
                                                    )}
                                                </div>
                                                <p className="text-[11px] text-app-text-light">
                                                    {option.description}
                                                </p>
                                            </button>
                                        );
                                    })}
                                </div>

                                <div className="flex items-center gap-2.5 pt-1">
                                    <button
                                        type="submit"
                                        disabled={savingVehicle}
                                        className="px-5 py-2 rounded-lg bg-app-green hover:bg-app-green-light text-white text-xs font-semibold transition-colors disabled:opacity-60"
                                    >
                                        {savingVehicle ? "Saving..." : "Save Vehicle"}
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => {
                                            setVehicleType(deliveryPartner.vehicleType || "bike");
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
                                    Change your password to keep your delivery account protected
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
                                Sign out of your KisanKo delivery partner account on this device
                            </p>
                        </div>
                    </div>

                    <button
                        type="button"
                        onClick={() => logoutDelivery()}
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

export default DeliveryAccountSettings;
