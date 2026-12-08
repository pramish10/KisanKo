import { useCallback, useEffect, useState, type FormEvent } from "react";
import {
    MailIcon,
    MapIcon,
    PhoneIcon,
    PlusIcon,
    SearchIcon,
    ShieldIcon,
    StoreIcon,
    Trash2Icon,
    XIcon,
} from "lucide-react";
import toast from "react-hot-toast";
import Loading from "../../components/Loading";
import AdminProfileModal from "../../components/admin/AdminProfileModal";
import AdminLocationMapModal, {
    type AdminLocationMapTarget,
} from "../../components/admin/AdminLocationMapModal";
import { useAppContext } from "../../context/AppContext";
import type { GeoLocation } from "../../types";

interface ManagedSeller {
    _id: string;
    name: string;
    shopName: string;
    email: string;
    phone: string;
    location?: GeoLocation;
    isActive: boolean;
    createdAt: string;
}

export default function AdminSellers() {
    const { axios } = useAppContext();
    const [sellers, setSellers] = useState<ManagedSeller[]>([]);
    const [defaultSellerEmail, setDefaultSellerEmail] = useState<string | null>(null);
    const [loading, setLoading] = useState(true);
    const [search, setSearch] = useState("");
    const [showForm, setShowForm] = useState(false);
    const [saving, setSaving] = useState(false);
    const [busyId, setBusyId] = useState<string | null>(null);
    const [deleteTarget, setDeleteTarget] = useState<ManagedSeller | null>(null);
    const [selectedSellerId, setSelectedSellerId] = useState<string | null>(null);
    const [mapTarget, setMapTarget] = useState<AdminLocationMapTarget | null>(null);
    const [form, setForm] = useState({
        name: "",
        shopName: "",
        email: "",
        phone: "",
        password: "",
    });

    const refreshSellers = useCallback(async () => {
        try {
            const { data } = await axios.get("/api/admin/sellers");
            if (data.success) {
                setSellers(data.sellers || []);
                setDefaultSellerEmail(data.defaultSellerEmail || null);
            } else {
                toast.error(data.message || "Failed to load sellers");
            }
        } catch (error) {
            const message = error instanceof Error ? error.message : "Something went wrong";
            toast.error(message);
        }
    }, [axios]);

    useEffect(() => {
        const fetchSellers = async () => {
            try {
                const { data } = await axios.get("/api/admin/sellers");
                if (data.success) {
                    setSellers(data.sellers || []);
                    setDefaultSellerEmail(data.defaultSellerEmail || null);
                } else {
                    toast.error(data.message || "Failed to load sellers");
                }
            } catch (error) {
                const message = error instanceof Error ? error.message : "Something went wrong";
                toast.error(message);
            } finally {
                setLoading(false);
            }
        };

        fetchSellers();
    }, [axios]);

    const handleCreate = async (e: FormEvent) => {
        e.preventDefault();
        try {
            setSaving(true);
            const { data } = await axios.post("/api/admin/sellers", form);
            if (data.success && data.seller) {
                setSellers((prev) => [data.seller, ...prev]);
                setForm({ name: "", shopName: "", email: "", phone: "", password: "" });
                setShowForm(false);
                toast.success(data.message);
            } else {
                toast.error(data.message || "Failed to create seller");
            }
        } catch (error) {
            const message = error instanceof Error ? error.message : "Something went wrong";
            toast.error(message);
        } finally {
            setSaving(false);
        }
    };

    const handleToggleStatus = async (seller: ManagedSeller) => {
        try {
            setBusyId(seller._id);
            const { data } = await axios.patch(`/api/admin/sellers/${seller._id}/toggle-status`);
            if (data.success) {
                setSellers((prev) =>
                    prev.map((s) => (s._id === seller._id ? { ...s, isActive: data.isActive } : s))
                );
                toast.success(data.message);
            } else {
                toast.error(data.message);
            }
        } catch (error) {
            const message = error instanceof Error ? error.message : "Something went wrong";
            toast.error(message);
        } finally {
            setBusyId(null);
        }
    };

    const handleDelete = async () => {
        if (!deleteTarget) return;
        try {
            setBusyId(deleteTarget._id);
            const { data } = await axios.delete(`/api/admin/sellers/${deleteTarget._id}`);
            if (data.success) {
                setSellers((prev) => prev.filter((s) => s._id !== deleteTarget._id));
                toast.success(data.message);
                setDeleteTarget(null);
            } else {
                toast.error(data.message);
            }
        } catch (error) {
            const message = error instanceof Error ? error.message : "Something went wrong";
            toast.error(message);
        } finally {
            setBusyId(null);
        }
    };

    const filtered = sellers.filter((s) => {
        const q = search.trim().toLowerCase();
        if (!q) return true;
        return (
            s.name.toLowerCase().includes(q) ||
            s.shopName.toLowerCase().includes(q) ||
            s.email.toLowerCase().includes(q)
        );
    });

    if (loading) return <Loading />;

    return (
        <div className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                    <h1 className="text-xl font-semibold text-zinc-900">
                        Sellers ({sellers.length + (defaultSellerEmail ? 1 : 0)})
                    </h1>
                    <p className="text-sm text-app-text-light mt-0.5">
                        Create and manage sellers. Click any seller name to inspect details or
                        change password.
                    </p>
                </div>
                <div className="flex items-center gap-3">
                    <div className="relative flex-1 sm:w-56">
                        <SearchIcon className="size-4 text-zinc-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                        <input
                            type="text"
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            placeholder="Search sellers..."
                            className="w-full pl-10 pr-4 py-2 text-sm rounded-xl bg-white border border-app-border focus:border-app-green outline-none"
                        />
                    </div>
                    <button
                        type="button"
                        onClick={() => setShowForm(true)}
                        className="px-4 py-2 bg-app-green text-white text-sm font-semibold rounded-xl hover:bg-app-green-light transition-colors flex items-center gap-2 shrink-0 cursor-pointer"
                    >
                        <PlusIcon className="size-4" /> Add Seller
                    </button>
                </div>
            </div>

            {/* Primary Env Seller Card */}
            {defaultSellerEmail && (
                <div className="bg-white rounded-2xl border border-app-green/30 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <button
                        type="button"
                        onClick={() => setSelectedSellerId("primary-seller")}
                        className="flex items-center gap-3 text-left group cursor-pointer"
                    >
                        <div className="size-10 rounded-full bg-app-green flex-center shrink-0">
                            <ShieldIcon className="size-5 text-white" />
                        </div>
                        <div>
                            <div className="flex items-center gap-2 flex-wrap">
                                <p className="font-semibold text-zinc-900 text-sm group-hover:text-app-green group-hover:underline transition-colors">
                                    Primary Seller Account
                                </p>
                                <span className="px-2 py-0.5 text-[10px] font-semibold rounded-full bg-app-green/10 text-app-green">
                                    Env Configured
                                </span>
                            </div>
                            <p className="text-xs text-zinc-500 mt-0.5">{defaultSellerEmail}</p>
                        </div>
                    </button>
                    <span className="px-2.5 py-1 text-xs font-semibold rounded-full bg-green-100 text-green-700 w-fit">
                        Active
                    </span>
                </div>
            )}

            {/* Managed Sellers Grid */}
            {filtered.length === 0 ? (
                <div className="text-center py-14 bg-white rounded-2xl border border-app-border">
                    <StoreIcon className="size-12 text-app-border mx-auto mb-3" />
                    <p className="text-lg font-semibold text-zinc-900 mb-1">
                        {search ? "No matching sellers" : "No additional sellers yet"}
                    </p>
                    <p className="text-sm text-zinc-500">
                        {search
                            ? "Try a different search query."
                            : "Click Add Seller to onboard a new seller account."}
                    </p>
                </div>
            ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                    {filtered.map((s) => (
                        <div
                            key={s._id}
                            className="bg-white rounded-2xl border border-app-border p-5 space-y-3"
                        >
                            <div className="flex items-start justify-between gap-2">
                                <button
                                    type="button"
                                    onClick={() => setSelectedSellerId(s._id)}
                                    className="flex items-center gap-3 min-w-0 text-left group cursor-pointer"
                                >
                                    <div className="size-10 rounded-full bg-app-green flex-center shrink-0">
                                        <span className="text-white font-semibold text-sm">
                                            {s.name.charAt(0).toUpperCase()}
                                        </span>
                                    </div>
                                    <div className="min-w-0">
                                        <p className="font-semibold text-zinc-900 text-sm truncate group-hover:text-app-green group-hover:underline transition-colors">
                                            {s.name}
                                        </p>
                                        <p className="text-xs text-zinc-500 truncate">
                                            {s.shopName || "KisanKo Seller"}
                                        </p>
                                    </div>
                                </button>
                                <span
                                    className={`px-2.5 py-1 text-[10px] font-semibold rounded-full shrink-0 ${
                                        s.isActive
                                            ? "bg-green-100 text-green-700"
                                            : "bg-red-100 text-red-700"
                                    }`}
                                >
                                    {s.isActive ? "Active" : "Inactive"}
                                </span>
                            </div>

                            <div className="space-y-1.5 text-sm text-zinc-600">
                                <p className="flex items-center gap-2 truncate">
                                    <MailIcon className="size-3.5 text-zinc-400 shrink-0" />
                                    <span className="truncate">{s.email}</span>
                                </p>
                                {s.phone && (
                                    <p className="flex items-center gap-2">
                                        <PhoneIcon className="size-3.5 text-zinc-400 shrink-0" />
                                        {s.phone}
                                    </p>
                                )}
                            </div>

                            <div className="flex items-center gap-2 pt-1">
                                <button
                                    type="button"
                                    onClick={() =>
                                        setMapTarget({
                                            kind: "person",
                                            role: "seller",
                                            name: s.shopName || s.name,
                                            subtitle: `${s.name} • ${s.email}`,
                                            phone: s.phone,
                                            points: [
                                                {
                                                    id: s._id,
                                                    label: s.shopName || s.name,
                                                    address:
                                                        s.location?.address ||
                                                        "Lazimpat Road, Kathmandu 44600",
                                                    lat: s.location?.lat ?? 27.7215,
                                                    lng: s.location?.lng ?? 85.3208,
                                                },
                                            ],
                                        })
                                    }
                                    className="px-3 py-2 text-xs font-semibold rounded-lg border border-app-border text-zinc-700 hover:border-app-green hover:text-app-green transition-colors inline-flex items-center gap-1 cursor-pointer"
                                >
                                    <MapIcon className="size-3.5" />
                                    Map
                                </button>
                                <button
                                    type="button"
                                    disabled={busyId === s._id}
                                    onClick={() => handleToggleStatus(s)}
                                    className={`flex-1 py-2 text-xs font-medium rounded-lg transition-colors cursor-pointer disabled:opacity-60 ${
                                        s.isActive
                                            ? "bg-amber-50 text-amber-700 hover:bg-amber-100"
                                            : "bg-green-50 text-green-700 hover:bg-green-100"
                                    }`}
                                >
                                    {s.isActive ? "Deactivate" : "Activate"}
                                </button>
                                <button
                                    type="button"
                                    disabled={busyId === s._id}
                                    onClick={() => setDeleteTarget(s)}
                                    aria-label={`Delete ${s.name}`}
                                    className="p-2 rounded-lg text-zinc-400 hover:text-red-600 hover:bg-red-50 transition-colors cursor-pointer disabled:opacity-60"
                                >
                                    <Trash2Icon className="size-4" />
                                </button>
                            </div>
                        </div>
                    ))}
                </div>
            )}

            {/* Add Seller Modal */}
            {showForm && (
                <>
                    <div
                        className="fixed inset-0 bg-black/40 backdrop-blur-xs z-50"
                        onClick={() => setShowForm(false)}
                    />
                    <div className="fixed inset-0 z-50 flex-center p-4">
                        <form
                            onSubmit={handleCreate}
                            className="bg-white rounded-2xl p-6 w-full max-w-lg border border-app-border shadow-xl animate-fade-in"
                        >
                            <div className="flex items-center justify-between mb-5">
                                <h2 className="text-lg font-semibold text-app-green">Onboard Seller</h2>
                                <button
                                    type="button"
                                    onClick={() => setShowForm(false)}
                                    className="p-2 hover:bg-app-cream rounded-lg cursor-pointer"
                                >
                                    <XIcon className="size-5" />
                                </button>
                            </div>
                            <div className="space-y-4">
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                    <div>
                                        <label className="block text-sm font-medium text-app-green mb-1.5">
                                            Full Name
                                        </label>
                                        <input
                                            type="text"
                                            required
                                            value={form.name}
                                            onChange={(e) => setForm({ ...form, name: e.target.value })}
                                            placeholder="Ram Shrestha"
                                            className="w-full px-4 py-2.5 text-sm rounded-xl border border-app-border focus:border-app-green outline-none"
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-sm font-medium text-app-green mb-1.5">
                                            Shop / Farm Name
                                        </label>
                                        <input
                                            type="text"
                                            value={form.shopName}
                                            onChange={(e) =>
                                                setForm({ ...form, shopName: e.target.value })
                                            }
                                            placeholder="Himalayan Fresh Farm"
                                            className="w-full px-4 py-2.5 text-sm rounded-xl border border-app-border focus:border-app-green outline-none"
                                        />
                                    </div>
                                </div>
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                    <div>
                                        <label className="block text-sm font-medium text-app-green mb-1.5">
                                            Email
                                        </label>
                                        <input
                                            type="email"
                                            required
                                            value={form.email}
                                            onChange={(e) => setForm({ ...form, email: e.target.value })}
                                            placeholder="seller2@kisanko.com"
                                            className="w-full px-4 py-2.5 text-sm rounded-xl border border-app-border focus:border-app-green outline-none"
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-sm font-medium text-app-green mb-1.5">
                                            Password
                                        </label>
                                        <input
                                            type="password"
                                            required
                                            minLength={6}
                                            value={form.password}
                                            onChange={(e) =>
                                                setForm({ ...form, password: e.target.value })
                                            }
                                            placeholder="Min 6 characters"
                                            className="w-full px-4 py-2.5 text-sm rounded-xl border border-app-border focus:border-app-green outline-none"
                                        />
                                    </div>
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-app-green mb-1.5">
                                        Phone
                                    </label>
                                    <input
                                        type="text"
                                        value={form.phone}
                                        onChange={(e) => setForm({ ...form, phone: e.target.value })}
                                        placeholder="+977 980-0000000"
                                        className="w-full px-4 py-2.5 text-sm rounded-xl border border-app-border focus:border-app-green outline-none"
                                    />
                                </div>
                            </div>
                            <button
                                type="submit"
                                disabled={saving}
                                className="mt-6 w-full py-3 bg-app-green text-white font-semibold rounded-xl hover:bg-app-green-light transition-colors disabled:opacity-60 cursor-pointer"
                            >
                                {saving ? "Creating..." : "Create Seller"}
                            </button>
                        </form>
                    </div>
                </>
            )}

            {/* Delete Confirmation Modal */}
            {deleteTarget && (
                <>
                    <div
                        className="fixed inset-0 bg-black/40 backdrop-blur-xs z-50"
                        onClick={() => setDeleteTarget(null)}
                    />
                    <div className="fixed inset-0 z-50 flex-center p-4">
                        <div className="bg-white rounded-2xl p-6 w-full max-w-md border border-app-border shadow-xl animate-fade-in">
                            <h2 className="text-lg font-semibold text-zinc-900">Delete Seller?</h2>
                            <p className="text-sm text-zinc-600 mt-2">
                                Permanently delete seller{" "}
                                <span className="font-semibold">{deleteTarget.name}</span> (
                                {deleteTarget.email})? They will lose access to the Seller Portal.
                            </p>
                            <div className="flex justify-end gap-2 mt-6">
                                <button
                                    type="button"
                                    onClick={() => setDeleteTarget(null)}
                                    className="px-4 py-2 text-sm font-medium rounded-xl border border-app-border text-zinc-700 hover:bg-zinc-50 cursor-pointer"
                                >
                                    Cancel
                                </button>
                                <button
                                    type="button"
                                    disabled={busyId === deleteTarget._id}
                                    onClick={handleDelete}
                                    className="px-4 py-2 text-sm font-semibold rounded-xl bg-red-600 text-white hover:bg-red-700 disabled:opacity-60 cursor-pointer"
                                >
                                    {busyId === deleteTarget._id ? "Deleting..." : "Delete"}
                                </button>
                            </div>
                        </div>
                    </div>
                </>
            )}
            {/* Profile Details & Password Modal */}
            <AdminProfileModal
                role="seller"
                profileId={selectedSellerId}
                onClose={() => setSelectedSellerId(null)}
                onPasswordChanged={refreshSellers}
            />

            <AdminLocationMapModal target={mapTarget} onClose={() => setMapTarget(null)} />
        </div>
    );
}
