import { useCallback, useEffect, useMemo, useState } from "react";
import {
    ClockIcon,
    MapPinIcon,
    NavigationIcon,
    PhoneIcon,
    RadioIcon,
    RefreshCwIcon,
    SearchIcon,
    ShoppingBagIcon,
    StoreIcon,
    TruckIcon,
    UserIcon,
} from "lucide-react";
import { MapContainer, Marker, Polyline, Popup, TileLayer, useMap } from "react-leaflet";
import "leaflet/dist/leaflet.css";
import toast from "react-hot-toast";
import Loading from "../../components/Loading";
import MapBoundsHelper from "../../components/MapBoundsHelper";
import { normalizeBackendOrder, useAppContext } from "../../context/AppContext";
import { statusColors } from "../../assets/assets";
import {
    calculateDistanceKm,
    customerMapIcon,
    riderMapIcon,
    sellerMapIcon,
} from "../../utils/mapIcons";
import type { Address, Order } from "../../types";

interface AdminMapCustomer {
    _id: string;
    name: string;
    email: string;
    phone: string;
    isActive: boolean;
    addresses: Address[];
    location: {
        address: string;
        label: string;
        lat: number;
        lng: number;
    } | null;
}

interface AdminMapSeller {
    _id: string;
    name: string;
    shopName: string;
    email: string;
    phone: string;
    isActive: boolean;
    location: {
        address: string;
        lat: number;
        lng: number;
    };
}

interface AdminMapPartner {
    _id: string;
    name: string;
    email: string;
    phone: string;
    vehicleType: "bike" | "scooter" | "car";
    isActive: boolean;
    isAvailable: boolean;
    activeDeliveries: number;
    location: {
        address: string;
        lat: number;
        lng: number;
        updatedAt?: string | null;
    };
}

type MapFilter = "all" | "delivery" | "sellers" | "customers" | "orders";

type SelectedEntity =
    | { kind: "delivery"; item: AdminMapPartner }
    | { kind: "seller"; item: AdminMapSeller }
    | { kind: "customer"; item: AdminMapCustomer }
    | { kind: "order"; item: Order }
    | null;

const isValidCoord = (lat?: number, lng?: number) =>
    typeof lat === "number" &&
    typeof lng === "number" &&
    Number.isFinite(lat) &&
    Number.isFinite(lng) &&
    !(lat === 0 && lng === 0);

function FlyToHelper({ target }: { target: [number, number] | null }) {
    const map = useMap();
    useEffect(() => {
        if (!target) return;
        map.flyTo(target, 15, { duration: 0.6 });
    }, [target, map]);
    return null;
}

export default function AdminLiveMap() {
    const { axios, currency, setIsAdmin, navigate } = useAppContext();

    const [customers, setCustomers] = useState<AdminMapCustomer[]>([]);
    const [sellers, setSellers] = useState<AdminMapSeller[]>([]);
    const [partners, setPartners] = useState<AdminMapPartner[]>([]);
    const [orders, setOrders] = useState<Order[]>([]);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [autoRefresh, setAutoRefresh] = useState(true);
    const [lastSyncedAt, setLastSyncedAt] = useState<Date | null>(null);

    const [filter, setFilter] = useState<MapFilter>("all");
    const [search, setSearch] = useState("");
    const [selectedKey, setSelectedKey] = useState<{
        kind: "delivery" | "seller" | "customer" | "order";
        id: string;
    } | null>(null);
    const [focusCoords, setFocusCoords] = useState<[number, number] | null>(null);

    const selected = useMemo<SelectedEntity>(() => {
        if (!selectedKey) return null;
        if (selectedKey.kind === "delivery") {
            const item = partners.find((p) => p._id === selectedKey.id);
            return item ? { kind: "delivery", item } : null;
        }
        if (selectedKey.kind === "seller") {
            const item = sellers.find((s) => s._id === selectedKey.id);
            return item ? { kind: "seller", item } : null;
        }
        if (selectedKey.kind === "customer") {
            const item = customers.find((c) => c._id === selectedKey.id);
            return item ? { kind: "customer", item } : null;
        }
        const item = orders.find((o) => o._id === selectedKey.id);
        return item ? { kind: "order", item } : null;
    }, [selectedKey, partners, sellers, customers, orders]);

    const fetchLocations = useCallback(
        async (showSpinner = false) => {
            if (showSpinner) setRefreshing(true);
            try {
                const { data } = await axios.get("/api/admin/locations");
                if (data.success) {
                    setCustomers(data.customers || []);
                    setSellers(data.sellers || []);
                    setPartners(data.deliveryPartners || []);
                    setOrders((data.orders || []).map(normalizeBackendOrder));
                    setLastSyncedAt(new Date());
                } else {
                    if (data.message === "Not Authorized") {
                        setIsAdmin(false);
                        toast.error("Admin session expired. Please sign in again.");
                        navigate("/admin/login");
                        return;
                    }
                    toast.error(data.message || "Failed to load live locations");
                }
            } catch (error) {
                const message = error instanceof Error ? error.message : "Something went wrong";
                toast.error(message);
            } finally {
                setLoading(false);
                setRefreshing(false);
            }
        },
        [axios, navigate, setIsAdmin]
    );

    useEffect(() => {
        let active = true;
        const load = async () => {
            try {
                const { data } = await axios.get("/api/admin/locations");
                if (!active) return;
                if (data.success) {
                    setCustomers(data.customers || []);
                    setSellers(data.sellers || []);
                    setPartners(data.deliveryPartners || []);
                    setOrders((data.orders || []).map(normalizeBackendOrder));
                    setLastSyncedAt(new Date());
                } else {
                    if (data.message === "Not Authorized") {
                        setIsAdmin(false);
                        toast.error("Admin session expired. Please sign in again.");
                        navigate("/admin/login");
                        return;
                    }
                    toast.error(data.message || "Failed to load live locations");
                }
            } catch (error) {
                if (!active) return;
                const message = error instanceof Error ? error.message : "Something went wrong";
                toast.error(message);
            } finally {
                if (active) setLoading(false);
            }
        };
        load();
        return () => {
            active = false;
        };
    }, [axios, navigate, setIsAdmin]);

    useEffect(() => {
        if (!autoRefresh) return;
        const interval = window.setInterval(() => {
            fetchLocations(false);
        }, 15000);
        return () => window.clearInterval(interval);
    }, [autoRefresh, fetchLocations]);

    const q = search.trim().toLowerCase();

    const filteredPartners = useMemo(
        () =>
            partners.filter((p) => {
                if (!q) return true;
                return (
                    p.name.toLowerCase().includes(q) ||
                    p.email.toLowerCase().includes(q) ||
                    p.phone.toLowerCase().includes(q) ||
                    (p.location?.address || "").toLowerCase().includes(q)
                );
            }),
        [partners, q]
    );

    const filteredSellers = useMemo(
        () =>
            sellers.filter((s) => {
                if (!q) return true;
                return (
                    s.name.toLowerCase().includes(q) ||
                    s.shopName.toLowerCase().includes(q) ||
                    s.email.toLowerCase().includes(q) ||
                    (s.location?.address || "").toLowerCase().includes(q)
                );
            }),
        [sellers, q]
    );

    const filteredCustomers = useMemo(
        () =>
            customers.filter((c) => {
                if (!q) return true;
                return (
                    c.name.toLowerCase().includes(q) ||
                    c.email.toLowerCase().includes(q) ||
                    c.phone.toLowerCase().includes(q) ||
                    (c.location?.address || "").toLowerCase().includes(q)
                );
            }),
        [customers, q]
    );

    const filteredOrders = useMemo(
        () =>
            orders.filter((o) => {
                if (!q) return true;
                const cust = typeof o.user === "object" && o.user !== null ? o.user : null;
                return (
                    o._id.toLowerCase().includes(q) ||
                    o._id.slice(-6).toLowerCase().includes(q) ||
                    (cust?.name || "").toLowerCase().includes(q) ||
                    (o.pickupLocation?.shopName || "").toLowerCase().includes(q) ||
                    (o.deliveryPartner?.name || "").toLowerCase().includes(q)
                );
            }),
        [orders, q]
    );

    const selectedOrderCoords = useMemo(() => {
        if (!selected || selected.kind !== "order") return null;
        const order = selected.item;
        const sellerCoords: [number, number] = isValidCoord(
            order.pickupLocation?.lat,
            order.pickupLocation?.lng
        )
            ? [order.pickupLocation!.lat, order.pickupLocation!.lng]
            : [27.7215, 85.3208];
        const customerCoords: [number, number] = isValidCoord(
            order.shippingAddress.lat,
            order.shippingAddress.lng
        )
            ? [order.shippingAddress.lat, order.shippingAddress.lng]
            : [27.7172, 85.324];
        const riderCoords: [number, number] | null = isValidCoord(
            order.liveLocation?.lat,
            order.liveLocation?.lng
        )
            ? [order.liveLocation!.lat, order.liveLocation!.lng]
            : isValidCoord(
                    order.deliveryPartner?.location?.lat,
                    order.deliveryPartner?.location?.lng
                )
              ? [order.deliveryPartner!.location!.lat, order.deliveryPartner!.location!.lng]
              : null;

        const pts: [number, number][] = [sellerCoords, customerCoords];
        if (riderCoords) pts.push(riderCoords);

        return {
            sellerCoords,
            customerCoords,
            riderCoords,
            points: pts,
            storeToCustomerKm: calculateDistanceKm(
                sellerCoords[0],
                sellerCoords[1],
                customerCoords[0],
                customerCoords[1]
            ),
        };
    }, [selected]);

    const boundsPoints = useMemo<[number, number][]>(() => {
        if (selectedOrderCoords) return selectedOrderCoords.points;
        const pts: [number, number][] = [];
        if (filter === "all" || filter === "delivery") {
            for (const p of filteredPartners) {
                if (isValidCoord(p.location?.lat, p.location?.lng)) {
                    pts.push([p.location.lat, p.location.lng]);
                }
            }
        }
        if (filter === "all" || filter === "sellers") {
            for (const s of filteredSellers) {
                if (isValidCoord(s.location?.lat, s.location?.lng)) {
                    pts.push([s.location.lat, s.location.lng]);
                }
            }
        }
        if (filter === "all" || filter === "customers") {
            for (const c of filteredCustomers) {
                if (c.location && isValidCoord(c.location.lat, c.location.lng)) {
                    pts.push([c.location.lat, c.location.lng]);
                }
            }
        }
        return pts;
    }, [selectedOrderCoords, filter, filteredPartners, filteredSellers, filteredCustomers]);

    if (loading) return <Loading />;

    const showPartners = !selectedOrderCoords && (filter === "all" || filter === "delivery");
    const showSellers = !selectedOrderCoords && (filter === "all" || filter === "sellers");
    const showCustomers = !selectedOrderCoords && (filter === "all" || filter === "customers");

    const filterTabs: { key: MapFilter; label: string; count: number }[] = [
        {
            key: "all",
            label: "Everyone",
            count: partners.length + sellers.length + customers.length,
        },
        { key: "delivery", label: "Riders", count: partners.length },
        { key: "sellers", label: "Sellers", count: sellers.length },
        { key: "customers", label: "Customers", count: customers.length },
        { key: "orders", label: "Orders", count: orders.length },
    ];

    return (
        <div className="space-y-5">
            {/* Header */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                    <h1 className="text-xl font-semibold text-zinc-900">
                        Live Location Map
                    </h1>
                    <p className="text-sm text-app-text-light mt-0.5">
                        Inspect live locations of any delivery partner, seller, customer, or order directly on the in-app map anytime.
                    </p>
                </div>

                <div className="flex items-center gap-2 flex-wrap">
                    <button
                        type="button"
                        onClick={() => setAutoRefresh((prev) => !prev)}
                        className={`px-3 py-2 rounded-xl text-xs font-semibold border transition-colors inline-flex items-center gap-1.5 cursor-pointer ${
                            autoRefresh
                                ? "bg-green-50 text-green-700 border-green-200"
                                : "bg-white text-zinc-600 border-app-border"
                        }`}
                    >
                        <RadioIcon className={`size-3.5 ${autoRefresh ? "animate-pulse" : ""}`} />
                        {autoRefresh ? "Live Auto-Sync On" : "Auto-Sync Paused"}
                    </button>

                    <button
                        type="button"
                        disabled={refreshing}
                        onClick={() => fetchLocations(true)}
                        className="px-3.5 py-2 rounded-xl bg-white border border-app-border text-xs font-semibold text-zinc-700 hover:border-app-green hover:text-app-green transition-colors inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
                    >
                        <RefreshCwIcon className={`size-3.5 ${refreshing ? "animate-spin" : ""}`} />
                        {refreshing ? "Syncing..." : "Refresh"}
                    </button>
                </div>
            </div>

            {/* Filter Pills + Search */}
            <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2 flex-wrap">
                    {filterTabs.map((t) => (
                        <button
                            key={t.key}
                            type="button"
                            onClick={() => {
                                setFilter(t.key);
                                if (t.key !== "orders" && selected?.kind === "order") {
                                    setSelectedKey(null);
                                }
                            }}
                            className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                                filter === t.key
                                    ? "bg-app-green text-white"
                                    : "bg-white border border-app-border text-zinc-600 hover:border-app-green hover:text-app-green"
                            }`}
                        >
                            {t.label} ({t.count})
                        </button>
                    ))}
                </div>

                <div className="relative w-full sm:w-64">
                    <SearchIcon className="size-4 text-zinc-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                        type="text"
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        placeholder="Search anyone or order ID..."
                        className="w-full pl-10 pr-4 py-2 text-sm rounded-xl bg-white border border-app-border focus:border-app-green outline-none"
                    />
                </div>
            </div>

            {/* Main Split: Interactive Map + Live Directory */}
            <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
                {/* Interactive In-App Leaflet Map */}
                <div className="xl:col-span-8 bg-white rounded-2xl border border-app-border overflow-hidden">
                    <div className="px-4 py-3 border-b border-app-border bg-app-cream/40 flex flex-wrap items-center justify-between gap-2 text-xs">
                        <div className="flex flex-wrap items-center gap-3.5">
                            <span className="inline-flex items-center gap-1.5 font-medium text-zinc-700">
                                <span className="size-2.5 rounded-full bg-teal-600" />
                                Active Riders
                            </span>
                            <span className="inline-flex items-center gap-1.5 font-medium text-zinc-700">
                                <span className="size-2.5 rounded-full bg-blue-600" />
                                Inactive Riders
                            </span>
                            <span className="inline-flex items-center gap-1.5 font-medium text-zinc-700">
                                <span className="size-2.5 rounded-full bg-green-800" />
                                Sellers
                            </span>
                            <span className="inline-flex items-center gap-1.5 font-medium text-zinc-700">
                                <span className="size-2.5 rounded-full bg-orange-600" />
                                Customers
                            </span>
                        </div>
                        <div className="flex items-center gap-2">
                            {selected && (
                                <button
                                    type="button"
                                    onClick={() => {
                                        setSelectedKey(null);
                                        setFocusCoords(null);
                                    }}
                                    className="px-2.5 py-1 rounded-lg bg-white border border-app-border text-[11px] font-semibold text-zinc-700 hover:border-app-green hover:text-app-green cursor-pointer"
                                >
                                    Show All Pins
                                </button>
                            )}
                            {lastSyncedAt && (
                                <span className="text-[11px] text-zinc-400">
                                    Synced {lastSyncedAt.toLocaleTimeString()}
                                </span>
                            )}
                        </div>
                    </div>

                    <div className="h-[460px] sm:h-[520px] relative z-0">
                        <MapContainer
                            center={[27.7172, 85.324]}
                            zoom={12}
                            className="h-full w-full"
                        >
                            <TileLayer
                                attribution="&copy; OpenStreetMap contributors"
                                url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                            />
                            {!focusCoords && boundsPoints.length > 0 && (
                                <MapBoundsHelper points={boundsPoints} />
                            )}
                            <FlyToHelper target={focusCoords} />

                            {/* Selected Order Route View (Seller + Customer + Rider) */}
                            {selected?.kind === "order" && selectedOrderCoords && (
                                <>
                                    <Marker
                                        position={selectedOrderCoords.sellerCoords}
                                        icon={sellerMapIcon(
                                            selected.item.pickupLocation?.shopName || "Seller"
                                        )}
                                    >
                                        <Popup>
                                            <div className="text-xs">
                                                <p className="font-bold text-green-800">
                                                    Pickup:{" "}
                                                    {selected.item.pickupLocation?.shopName ||
                                                        "KisanKo Store"}
                                                </p>
                                                <p className="text-zinc-600">
                                                    {selected.item.pickupLocation?.address}
                                                </p>
                                            </div>
                                        </Popup>
                                    </Marker>

                                    <Marker
                                        position={selectedOrderCoords.customerCoords}
                                        icon={customerMapIcon(
                                            typeof selected.item.user === "object" &&
                                                selected.item.user
                                                ? selected.item.user.name.split(" ")[0]
                                                : "Customer"
                                        )}
                                    >
                                        <Popup>
                                            <div className="text-xs">
                                                <p className="font-bold text-orange-700">
                                                    Customer:{" "}
                                                    {typeof selected.item.user === "object" &&
                                                    selected.item.user
                                                        ? selected.item.user.name
                                                        : "Customer"}
                                                </p>
                                                <p className="text-zinc-600">
                                                    {selected.item.shippingAddress.address},{" "}
                                                    {selected.item.shippingAddress.city}
                                                </p>
                                            </div>
                                        </Popup>
                                    </Marker>

                                    {selectedOrderCoords.riderCoords &&
                                        selected.item.deliveryPartner && (
                                            <>
                                                <Marker
                                                    position={selectedOrderCoords.riderCoords}
                                                    icon={riderMapIcon(
                                                        selected.item.deliveryPartner.name,
                                                        true
                                                    )}
                                                >
                                                    <Popup>
                                                        <div className="text-xs">
                                                            <p className="font-bold text-teal-800">
                                                                Rider:{" "}
                                                                {selected.item.deliveryPartner.name}
                                                            </p>
                                                            <p className="text-zinc-600 capitalize">
                                                                {
                                                                    selected.item.deliveryPartner
                                                                        .vehicleType
                                                                }
                                                            </p>
                                                        </div>
                                                    </Popup>
                                                </Marker>
                                                <Polyline
                                                    positions={[
                                                        selectedOrderCoords.riderCoords,
                                                        selectedOrderCoords.sellerCoords,
                                                    ]}
                                                    pathOptions={{
                                                        color: "#0f766e",
                                                        weight: 3,
                                                        dashArray: "4 6",
                                                    }}
                                                />
                                            </>
                                        )}

                                    <Polyline
                                        positions={[
                                            selectedOrderCoords.sellerCoords,
                                            selectedOrderCoords.customerCoords,
                                        ]}
                                        pathOptions={{
                                            color: "#ea580c",
                                            weight: 3.5,
                                            dashArray: "6 6",
                                        }}
                                    />
                                </>
                            )}

                            {/* Delivery Partner Markers */}
                            {showPartners &&
                                filteredPartners.map((partner) => {
                                    if (!isValidCoord(partner.location?.lat, partner.location?.lng)) {
                                        return null;
                                    }
                                    return (
                                        <Marker
                                            key={`partner-${partner._id}`}
                                            position={[partner.location.lat, partner.location.lng]}
                                            icon={riderMapIcon(
                                                partner.name.split(" ")[0],
                                                partner.isAvailable
                                            )}
                                            eventHandlers={{
                                                click: () => {
                                                    setSelectedKey({
                                                        kind: "delivery",
                                                        id: partner._id,
                                                    });
                                                    setFocusCoords([
                                                        partner.location.lat,
                                                        partner.location.lng,
                                                    ]);
                                                },
                                            }}
                                        >
                                            <Popup>
                                                <div className="text-xs space-y-0.5">
                                                    <p className="font-bold text-zinc-900">
                                                        {partner.name}
                                                    </p>
                                                    <p className="text-zinc-600 capitalize">
                                                        {partner.vehicleType} •{" "}
                                                        {partner.isAvailable ? "Active" : "Inactive"}
                                                    </p>
                                                    <p className="text-zinc-500">
                                                        {partner.location.address}
                                                    </p>
                                                    {partner.location.updatedAt && (
                                                        <p className="text-[10px] text-zinc-400">
                                                            Updated{" "}
                                                            {new Date(
                                                                partner.location.updatedAt
                                                            ).toLocaleTimeString()}
                                                        </p>
                                                    )}
                                                </div>
                                            </Popup>
                                        </Marker>
                                    );
                                })}

                            {/* Seller Markers */}
                            {showSellers &&
                                filteredSellers.map((seller) => {
                                    if (!isValidCoord(seller.location?.lat, seller.location?.lng)) {
                                        return null;
                                    }
                                    return (
                                        <Marker
                                            key={`seller-${seller._id}`}
                                            position={[seller.location.lat, seller.location.lng]}
                                            icon={sellerMapIcon(seller.shopName || seller.name)}
                                            eventHandlers={{
                                                click: () => {
                                                    setSelectedKey({
                                                        kind: "seller",
                                                        id: seller._id,
                                                    });
                                                    setFocusCoords([
                                                        seller.location.lat,
                                                        seller.location.lng,
                                                    ]);
                                                },
                                            }}
                                        >
                                            <Popup>
                                                <div className="text-xs space-y-0.5">
                                                    <p className="font-bold text-green-800">
                                                        {seller.shopName || seller.name}
                                                    </p>
                                                    <p className="text-zinc-600">{seller.name}</p>
                                                    <p className="text-zinc-500">
                                                        {seller.location.address}
                                                    </p>
                                                </div>
                                            </Popup>
                                        </Marker>
                                    );
                                })}

                            {/* Customer Markers */}
                            {showCustomers &&
                                filteredCustomers.map((customer) => {
                                    if (
                                        !customer.location ||
                                        !isValidCoord(customer.location.lat, customer.location.lng)
                                    ) {
                                        return null;
                                    }
                                    return (
                                        <Marker
                                            key={`customer-${customer._id}`}
                                            position={[customer.location.lat, customer.location.lng]}
                                            icon={customerMapIcon(customer.name.split(" ")[0])}
                                            eventHandlers={{
                                                click: () => {
                                                    setSelectedKey({
                                                        kind: "customer",
                                                        id: customer._id,
                                                    });
                                                    setFocusCoords([
                                                        customer.location!.lat,
                                                        customer.location!.lng,
                                                    ]);
                                                },
                                            }}
                                        >
                                            <Popup>
                                                <div className="text-xs space-y-0.5">
                                                    <p className="font-bold text-orange-700">
                                                        {customer.name}
                                                    </p>
                                                    <p className="text-zinc-600">
                                                        {customer.location.address}
                                                    </p>
                                                </div>
                                            </Popup>
                                        </Marker>
                                    );
                                })}
                        </MapContainer>
                    </div>

                    {/* Selected Entity Detail Strip */}
                    {selected && (
                        <div className="px-5 py-4 border-t border-app-border bg-app-cream/30 text-xs">
                            {selected.kind === "delivery" && (
                                <div className="flex flex-wrap items-center justify-between gap-3">
                                    <div className="space-y-1">
                                        <div className="flex items-center gap-2 flex-wrap">
                                            <TruckIcon className="size-4 text-teal-700" />
                                            <span className="font-bold text-sm text-zinc-900">
                                                {selected.item.name}
                                            </span>
                                            <span
                                                className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                                                    selected.item.isAvailable
                                                        ? "bg-green-100 text-green-700"
                                                        : "bg-zinc-200 text-zinc-700"
                                                }`}
                                            >
                                                {selected.item.isAvailable ? "Active" : "Inactive"}
                                            </span>
                                        </div>
                                        <p className="text-zinc-600">
                                            {selected.item.location.address} (
                                            {selected.item.location.lat.toFixed(5)},{" "}
                                            {selected.item.location.lng.toFixed(5)})
                                        </p>
                                        {selected.item.location.updatedAt && (
                                            <p className="text-[11px] text-zinc-400 flex items-center gap-1">
                                                <ClockIcon className="size-3" />
                                                Last GPS update:{" "}
                                                {new Date(
                                                    selected.item.location.updatedAt
                                                ).toLocaleString()}
                                            </p>
                                        )}
                                    </div>
                                    {selected.item.phone && (
                                        <a
                                            href={`tel:${selected.item.phone}`}
                                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-app-border text-app-green font-semibold hover:border-app-green"
                                        >
                                            <PhoneIcon className="size-3.5" />
                                            {selected.item.phone}
                                        </a>
                                    )}
                                </div>
                            )}

                            {selected.kind === "seller" && (
                                <div className="flex flex-wrap items-center justify-between gap-3">
                                    <div className="space-y-1">
                                        <div className="flex items-center gap-2">
                                            <StoreIcon className="size-4 text-green-800" />
                                            <span className="font-bold text-sm text-zinc-900">
                                                {selected.item.shopName || selected.item.name}
                                            </span>
                                            <span className="text-zinc-500">
                                                ({selected.item.name})
                                            </span>
                                        </div>
                                        <p className="text-zinc-600">
                                            {selected.item.location.address} (
                                            {selected.item.location.lat.toFixed(5)},{" "}
                                            {selected.item.location.lng.toFixed(5)})
                                        </p>
                                    </div>
                                    {selected.item.phone && (
                                        <a
                                            href={`tel:${selected.item.phone}`}
                                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-app-border text-app-green font-semibold hover:border-app-green"
                                        >
                                            <PhoneIcon className="size-3.5" />
                                            {selected.item.phone}
                                        </a>
                                    )}
                                </div>
                            )}

                            {selected.kind === "customer" && (
                                <div className="space-y-2">
                                    <div className="flex flex-wrap items-center justify-between gap-2">
                                        <div className="flex items-center gap-2">
                                            <UserIcon className="size-4 text-orange-600" />
                                            <span className="font-bold text-sm text-zinc-900">
                                                {selected.item.name}
                                            </span>
                                            <span className="text-zinc-500">
                                                ({selected.item.email})
                                            </span>
                                        </div>
                                        {selected.item.phone && (
                                            <a
                                                href={`tel:${selected.item.phone}`}
                                                className="inline-flex items-center gap-1 text-app-green font-semibold hover:underline"
                                            >
                                                <PhoneIcon className="size-3" />
                                                {selected.item.phone}
                                            </a>
                                        )}
                                    </div>
                                    {selected.item.addresses.length > 0 ? (
                                        <div className="flex flex-wrap gap-2">
                                            {selected.item.addresses.map((addr) => (
                                                <button
                                                    key={addr._id}
                                                    type="button"
                                                    onClick={() =>
                                                        isValidCoord(addr.lat, addr.lng) &&
                                                        setFocusCoords([addr.lat, addr.lng])
                                                    }
                                                    className="px-2.5 py-1.5 rounded-lg bg-white border border-app-border hover:border-app-green text-left cursor-pointer"
                                                >
                                                    <span className="font-semibold text-app-green">
                                                        {addr.label || "Home"}:{" "}
                                                    </span>
                                                    <span className="text-zinc-600">
                                                        {addr.address}, {addr.city}
                                                    </span>
                                                </button>
                                            ))}
                                        </div>
                                    ) : (
                                        <p className="text-zinc-500">
                                            No saved addresses for this customer.
                                        </p>
                                    )}
                                </div>
                            )}

                            {selected.kind === "order" && selectedOrderCoords && (
                                <div className="flex flex-wrap items-center justify-between gap-3">
                                    <div className="space-y-1">
                                        <div className="flex items-center gap-2 flex-wrap">
                                            <ShoppingBagIcon className="size-4 text-app-green" />
                                            <span className="font-bold text-sm text-zinc-900">
                                                Order #{selected.item._id.slice(-6).toUpperCase()}
                                            </span>
                                            <span
                                                className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                                                    statusColors[selected.item.status] ||
                                                    "bg-zinc-100 text-zinc-600"
                                                }`}
                                            >
                                                {selected.item.status}
                                            </span>
                                            <span className="text-zinc-600 font-semibold">
                                                {currency}
                                                {selected.item.total.toFixed(2)}
                                            </span>
                                        </div>
                                        <p className="text-zinc-600">
                                            Seller:{" "}
                                            <strong>
                                                {selected.item.pickupLocation?.shopName ||
                                                    "KisanKo Store"}
                                            </strong>{" "}
                                            → Customer:{" "}
                                            <strong>
                                                {typeof selected.item.user === "object" &&
                                                selected.item.user
                                                    ? selected.item.user.name
                                                    : "Customer"}
                                            </strong>{" "}
                                            ({selectedOrderCoords.storeToCustomerKm} km)
                                            {selected.item.deliveryPartner
                                                ? ` • Rider: ${selected.item.deliveryPartner.name}`
                                                : ""}
                                        </p>
                                    </div>
                                </div>
                            )}
                        </div>
                    )}
                </div>

                {/* Right Directory Panel */}
                <div className="xl:col-span-4 bg-white rounded-2xl border border-app-border overflow-hidden flex flex-col max-h-[600px]">
                    <div className="px-4 py-3 border-b border-app-border bg-app-cream/40">
                        <h2 className="text-sm font-bold text-zinc-900">
                            {filter === "orders"
                                ? `Orders (${filteredOrders.length})`
                                : filter === "delivery"
                                  ? `Delivery Partners (${filteredPartners.length})`
                                  : filter === "sellers"
                                    ? `Sellers (${filteredSellers.length})`
                                    : filter === "customers"
                                      ? `Customers (${filteredCustomers.length})`
                                      : "All Locations"}
                        </h2>
                        <p className="text-[11px] text-zinc-500 mt-0.5">
                            Click any entry to focus directly on the map.
                        </p>
                    </div>

                    <div className="overflow-y-auto divide-y divide-app-border flex-1">
                        {/* Orders List */}
                        {filter === "orders" &&
                            (filteredOrders.length === 0 ? (
                                <p className="p-6 text-center text-xs text-zinc-500">
                                    No matching orders found.
                                </p>
                            ) : (
                                filteredOrders.map((order) => {
                                    const cust =
                                        typeof order.user === "object" && order.user !== null
                                            ? order.user
                                            : null;
                                    const isSel =
                                        selected?.kind === "order" && selected.item._id === order._id;
                                    return (
                                        <button
                                            key={order._id}
                                            type="button"
                                            onClick={() => {
                                                setSelectedKey({ kind: "order", id: order._id });
                                                setFocusCoords(null);
                                            }}
                                            className={`w-full text-left px-4 py-3 transition-colors cursor-pointer ${
                                                isSel
                                                    ? "bg-app-green/10"
                                                    : "hover:bg-app-cream/50"
                                            }`}
                                        >
                                            <div className="flex items-center justify-between gap-2">
                                                <span className="font-mono text-xs font-bold text-zinc-900">
                                                    #{order._id.slice(-6).toUpperCase()}
                                                </span>
                                                <span
                                                    className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                                                        statusColors[order.status] ||
                                                        "bg-zinc-100 text-zinc-600"
                                                    }`}
                                                >
                                                    {order.status}
                                                </span>
                                            </div>
                                            <p className="text-xs text-zinc-700 mt-1 truncate">
                                                {order.pickupLocation?.shopName || "Store"} →{" "}
                                                {cust?.name || "Customer"}
                                            </p>
                                            {order.deliveryPartner && (
                                                <p className="text-[11px] text-teal-700 mt-0.5 flex items-center gap-1">
                                                    <TruckIcon className="size-3" />
                                                    {order.deliveryPartner.name}
                                                </p>
                                            )}
                                        </button>
                                    );
                                })
                            ))}

                        {/* Delivery Partners */}
                        {(filter === "all" || filter === "delivery") &&
                            filteredPartners.map((partner) => {
                                const isSel =
                                    selected?.kind === "delivery" &&
                                    selected.item._id === partner._id;
                                return (
                                    <button
                                        key={`dir-partner-${partner._id}`}
                                        type="button"
                                        onClick={() => {
                                            setSelectedKey({ kind: "delivery", id: partner._id });
                                            if (
                                                isValidCoord(
                                                    partner.location.lat,
                                                    partner.location.lng
                                                )
                                            ) {
                                                setFocusCoords([
                                                    partner.location.lat,
                                                    partner.location.lng,
                                                ]);
                                            }
                                        }}
                                        className={`w-full text-left px-4 py-3 transition-colors cursor-pointer ${
                                            isSel ? "bg-app-green/10" : "hover:bg-app-cream/50"
                                        }`}
                                    >
                                        <div className="flex items-center justify-between gap-2">
                                            <span className="text-xs font-bold text-zinc-900 flex items-center gap-1.5 truncate">
                                                <TruckIcon className="size-3.5 text-teal-700 shrink-0" />
                                                <span className="truncate">{partner.name}</span>
                                            </span>
                                            <span
                                                className={`px-2 py-0.5 rounded-full text-[10px] font-semibold shrink-0 ${
                                                    partner.isAvailable
                                                        ? "bg-green-100 text-green-700"
                                                        : "bg-zinc-200 text-zinc-600"
                                                }`}
                                            >
                                                {partner.isAvailable ? "Active" : "Inactive"}
                                            </span>
                                        </div>
                                        <p className="text-[11px] text-zinc-500 mt-1 truncate">
                                            {partner.location.address}
                                        </p>
                                    </button>
                                );
                            })}

                        {/* Sellers */}
                        {(filter === "all" || filter === "sellers") &&
                            filteredSellers.map((seller) => {
                                const isSel =
                                    selected?.kind === "seller" && selected.item._id === seller._id;
                                return (
                                    <button
                                        key={`dir-seller-${seller._id}`}
                                        type="button"
                                        onClick={() => {
                                            setSelectedKey({ kind: "seller", id: seller._id });
                                            if (
                                                isValidCoord(
                                                    seller.location.lat,
                                                    seller.location.lng
                                                )
                                            ) {
                                                setFocusCoords([
                                                    seller.location.lat,
                                                    seller.location.lng,
                                                ]);
                                            }
                                        }}
                                        className={`w-full text-left px-4 py-3 transition-colors cursor-pointer ${
                                            isSel ? "bg-app-green/10" : "hover:bg-app-cream/50"
                                        }`}
                                    >
                                        <div className="flex items-center justify-between gap-2">
                                            <span className="text-xs font-bold text-zinc-900 flex items-center gap-1.5 truncate">
                                                <StoreIcon className="size-3.5 text-green-800 shrink-0" />
                                                <span className="truncate">
                                                    {seller.shopName || seller.name}
                                                </span>
                                            </span>
                                            <span className="text-[10px] font-semibold text-green-700 bg-green-50 px-2 py-0.5 rounded-full shrink-0">
                                                Seller
                                            </span>
                                        </div>
                                        <p className="text-[11px] text-zinc-500 mt-1 truncate">
                                            {seller.location.address}
                                        </p>
                                    </button>
                                );
                            })}

                        {/* Customers */}
                        {(filter === "all" || filter === "customers") &&
                            filteredCustomers.map((customer) => {
                                const isSel =
                                    selected?.kind === "customer" &&
                                    selected.item._id === customer._id;
                                const hasLoc = Boolean(
                                    customer.location &&
                                        isValidCoord(customer.location.lat, customer.location.lng)
                                );
                                return (
                                    <button
                                        key={`dir-customer-${customer._id}`}
                                        type="button"
                                        onClick={() => {
                                            setSelectedKey({
                                                kind: "customer",
                                                id: customer._id,
                                            });
                                            if (hasLoc && customer.location) {
                                                setFocusCoords([
                                                    customer.location.lat,
                                                    customer.location.lng,
                                                ]);
                                            }
                                        }}
                                        className={`w-full text-left px-4 py-3 transition-colors cursor-pointer ${
                                            isSel ? "bg-app-green/10" : "hover:bg-app-cream/50"
                                        }`}
                                    >
                                        <div className="flex items-center justify-between gap-2">
                                            <span className="text-xs font-bold text-zinc-900 flex items-center gap-1.5 truncate">
                                                <MapPinIcon className="size-3.5 text-orange-600 shrink-0" />
                                                <span className="truncate">{customer.name}</span>
                                            </span>
                                            <span className="text-[10px] font-semibold text-orange-700 bg-orange-50 px-2 py-0.5 rounded-full shrink-0">
                                                {hasLoc ? "Pinned" : "No Addr"}
                                            </span>
                                        </div>
                                        <p className="text-[11px] text-zinc-500 mt-1 truncate">
                                            {customer.location?.address || customer.email}
                                        </p>
                                    </button>
                                );
                            })}

                        {filter !== "orders" &&
                            ((filter === "delivery" && filteredPartners.length === 0) ||
                                (filter === "sellers" && filteredSellers.length === 0) ||
                                (filter === "customers" && filteredCustomers.length === 0) ||
                                (filter === "all" &&
                                    filteredPartners.length === 0 &&
                                    filteredSellers.length === 0 &&
                                    filteredCustomers.length === 0)) && (
                                <div className="p-8 text-center text-xs text-zinc-500">
                                    <NavigationIcon className="size-7 text-zinc-300 mx-auto mb-2" />
                                    No matching locations found.
                                </div>
                            )}
                    </div>
                </div>
            </div>
        </div>
    );
}
