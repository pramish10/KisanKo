import { useEffect, useState } from "react";
import { MapIcon, SearchIcon, Trash2Icon, UsersIcon } from "lucide-react";
import toast from "react-hot-toast";
import Loading from "../../components/Loading";
import AdminProfileModal from "../../components/admin/AdminProfileModal";
import AdminLocationMapModal, {
    type AdminLocationMapTarget,
} from "../../components/admin/AdminLocationMapModal";
import { useAppContext } from "../../context/AppContext";
import type { Address } from "../../types";

interface ManagedUser {
    _id: string;
    name: string;
    email: string;
    phone: string;
    isActive: boolean;
    orderCount: number;
    addresses?: Address[];
    createdAt: string | null;
}

export default function AdminUsers() {
    const { axios } = useAppContext();
    const [users, setUsers] = useState<ManagedUser[]>([]);
    const [loading, setLoading] = useState(true);
    const [search, setSearch] = useState("");
    const [busyId, setBusyId] = useState<string | null>(null);
    const [deleteTarget, setDeleteTarget] = useState<ManagedUser | null>(null);
    const [selectedUserId, setSelectedUserId] = useState<string | null>(null);
    const [mapTarget, setMapTarget] = useState<AdminLocationMapTarget | null>(null);

    useEffect(() => {
        const fetchUsers = async () => {
            try {
                const { data } = await axios.get("/api/admin/users");
                if (data.success) {
                    setUsers(data.users || []);
                } else {
                    toast.error(data.message || "Failed to load users");
                }
            } catch (error) {
                const message = error instanceof Error ? error.message : "Something went wrong";
                toast.error(message);
            } finally {
                setLoading(false);
            }
        };

        fetchUsers();
    }, [axios]);

    const handleToggleStatus = async (user: ManagedUser) => {
        try {
            setBusyId(user._id);
            const { data } = await axios.patch(`/api/admin/users/${user._id}/toggle-status`);
            if (data.success) {
                setUsers((prev) =>
                    prev.map((u) => (u._id === user._id ? { ...u, isActive: data.isActive } : u))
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
            const { data } = await axios.delete(`/api/admin/users/${deleteTarget._id}`);
            if (data.success) {
                setUsers((prev) => prev.filter((u) => u._id !== deleteTarget._id));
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

    const filtered = users.filter((u) => {
        const q = search.trim().toLowerCase();
        if (!q) return true;
        return (
            u.name.toLowerCase().includes(q) ||
            u.email.toLowerCase().includes(q) ||
            u.phone.toLowerCase().includes(q)
        );
    });

    if (loading) return <Loading />;

    return (
        <div className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                    <h1 className="text-xl font-semibold text-zinc-900">Customers ({users.length})</h1>
                    <p className="text-sm text-app-text-light mt-0.5">
                        Click any customer name to view full details, addresses, or change password.
                    </p>
                </div>
                <div className="relative w-full sm:w-64">
                    <SearchIcon className="size-4 text-zinc-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                        type="text"
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        placeholder="Search users..."
                        className="w-full pl-10 pr-4 py-2 text-sm rounded-xl bg-white border border-app-border focus:border-app-green outline-none"
                    />
                </div>
            </div>

            {filtered.length === 0 ? (
                <div className="text-center py-16 bg-white rounded-2xl border border-app-border">
                    <UsersIcon className="size-12 text-app-border mx-auto mb-3" />
                    <p className="text-lg font-semibold text-zinc-900 mb-1">No users found</p>
                    <p className="text-sm text-zinc-500">
                        {search ? "Try a different search query." : "Registered customers will appear here."}
                    </p>
                </div>
            ) : (
                <div className="bg-white rounded-2xl border border-app-border overflow-hidden">
                    <div className="overflow-x-auto">
                        <table className="w-full text-left text-sm whitespace-nowrap">
                            <thead className="bg-app-cream/50 text-zinc-500 uppercase text-xs font-semibold">
                                <tr>
                                    <th className="px-6 py-3">User</th>
                                    <th className="px-6 py-3">Orders</th>
                                    <th className="px-6 py-3">Status</th>
                                    <th className="px-6 py-3">Joined</th>
                                    <th className="px-6 py-3 text-right">Actions</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-app-border">
                                {filtered.map((u) => (
                                    <tr key={u._id} className="hover:bg-zinc-50/50 transition-colors">
                                        <td className="px-6 py-4">
                                            <button
                                                type="button"
                                                onClick={() => setSelectedUserId(u._id)}
                                                className="flex items-center gap-3 text-left group cursor-pointer"
                                            >
                                                <div className="size-9 rounded-full bg-app-green text-white text-xs font-semibold flex-center shrink-0">
                                                    {u.name.charAt(0).toUpperCase()}
                                                </div>
                                                <div>
                                                    <p className="font-medium text-zinc-900 group-hover:text-app-green group-hover:underline transition-colors">
                                                        {u.name}
                                                    </p>
                                                    <p className="text-xs text-zinc-500">{u.email}</p>
                                                </div>
                                            </button>
                                        </td>
                                        <td className="px-6 py-4 text-zinc-600">{u.orderCount}</td>
                                        <td className="px-6 py-4">
                                            <span
                                                className={`px-2.5 py-1 text-xs font-semibold rounded-full ${
                                                    u.isActive
                                                        ? "bg-green-100 text-green-700"
                                                        : "bg-red-100 text-red-700"
                                                }`}
                                            >
                                                {u.isActive ? "Active" : "Deactivated"}
                                            </span>
                                        </td>
                                        <td className="px-6 py-4 text-zinc-500">
                                            {u.createdAt ? new Date(u.createdAt).toLocaleDateString() : "—"}
                                        </td>
                                        <td className="px-6 py-4">
                                            <div className="flex items-center justify-end gap-2">
                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        setMapTarget({
                                                            kind: "person",
                                                            role: "customer",
                                                            name: u.name,
                                                            subtitle: u.email,
                                                            phone: u.phone,
                                                            points: (u.addresses || []).map((a) => ({
                                                                id: a._id,
                                                                label: a.label || "Home",
                                                                address: [
                                                                    a.address,
                                                                    a.city,
                                                                    a.state,
                                                                    a.zip,
                                                                ]
                                                                    .filter(Boolean)
                                                                    .join(", "),
                                                                lat: a.lat,
                                                                lng: a.lng,
                                                                isDefault: a.isDefault,
                                                            })),
                                                        })
                                                    }
                                                    className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold rounded-lg border border-app-border text-zinc-700 hover:border-app-green hover:text-app-green transition-colors cursor-pointer"
                                                >
                                                    <MapIcon className="size-3.5" />
                                                    Map
                                                </button>
                                                <button
                                                    type="button"
                                                    disabled={busyId === u._id}
                                                    onClick={() => handleToggleStatus(u)}
                                                    className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors cursor-pointer disabled:opacity-60 ${
                                                        u.isActive
                                                            ? "bg-amber-50 text-amber-700 hover:bg-amber-100"
                                                            : "bg-green-50 text-green-700 hover:bg-green-100"
                                                    }`}
                                                >
                                                    {u.isActive ? "Deactivate" : "Activate"}
                                                </button>
                                                <button
                                                    type="button"
                                                    disabled={busyId === u._id}
                                                    onClick={() => setDeleteTarget(u)}
                                                    aria-label={`Delete ${u.name}`}
                                                    className="p-1.5 rounded-lg text-zinc-400 hover:text-red-600 hover:bg-red-50 transition-colors cursor-pointer disabled:opacity-60"
                                                >
                                                    <Trash2Icon className="size-4" />
                                                </button>
                                            </div>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>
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
                            <h2 className="text-lg font-semibold text-zinc-900">Delete Customer?</h2>
                            <p className="text-sm text-zinc-600 mt-2">
                                Permanently delete <span className="font-semibold">{deleteTarget.name}</span> (
                                {deleteTarget.email})? This action cannot be undone.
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
                role="customer"
                profileId={selectedUserId}
                onClose={() => setSelectedUserId(null)}
            />

            {/* In-App Location Map Modal */}
            <AdminLocationMapModal target={mapTarget} onClose={() => setMapTarget(null)} />
        </div>
    );
}
