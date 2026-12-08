import { useEffect, useMemo, useState } from "react";
import {
    BikeIcon,
    CarIcon,
    CheckCircle2Icon,
    Loader2Icon,
    MapPinIcon,
    NavigationIcon,
    PhoneIcon,
    RadioIcon,
    RefreshCwIcon,
    StoreIcon,
    TruckIcon,
    UserCheckIcon,
    XIcon,
} from "lucide-react";
import { Circle, MapContainer, Marker, Polyline, Popup, TileLayer } from "react-leaflet";
import "leaflet/dist/leaflet.css";
import toast from "react-hot-toast";
import type { DeliveryPartner, Order, PickupLocation } from "../../types";
import { useAppContext } from "../../context/AppContext";
import { customerMapIcon, riderMapIcon, sellerMapIcon, calculateDistanceKm } from "../../utils/mapIcons";
import MapBoundsHelper from "../MapBoundsHelper";

interface DispatchDeliveryModalProps {
    order: Order;
    initialMode?: "manual" | "auto";
    onClose: () => void;
    onDispatched: (updatedOrder: Order) => void;
}

const RADIUS_OPTIONS = [5, 10, 15, 25, 50];

export default function DispatchDeliveryModal({
    order,
    initialMode = "manual",
    onClose,
    onDispatched,
}: DispatchDeliveryModalProps) {
    const { axios, currency } = useAppContext();

    const [mode, setMode] = useState<"manual" | "auto">(initialMode);
    const [loadingPartners, setLoadingPartners] = useState(true);
    const [pickupLocation, setPickupLocation] = useState<PickupLocation>({
        sellerName: order.pickupLocation?.sellerName || "Seller",
        shopName: order.pickupLocation?.shopName || "KisanKo Store",
        address: order.pickupLocation?.address || "Lazimpat Road, Kathmandu 44600",
        phone: order.pickupLocation?.phone || "",
        lat: order.pickupLocation?.lat ?? 27.7215,
        lng: order.pickupLocation?.lng ?? 85.3208,
    });
    const [partners, setPartners] = useState<DeliveryPartner[]>([]);
    const [selectedPartnerId, setSelectedPartnerId] = useState<string>("");
    const [nearbyRadiusKm, setNearbyRadiusKm] = useState<number>(order.nearbyRadiusKm || 15);
    const [submitting, setSubmitting] = useState(false);

    const fetchNearestPartners = async () => {
        setLoadingPartners(true);
        try {
            const { data } = await axios.get("/api/order/delivery-partners");
            if (data.success) {
                if (data.pickupLocation) {
                    setPickupLocation(data.pickupLocation);
                }
                const list: DeliveryPartner[] = data.partners || [];
                setPartners(list);
                setSelectedPartnerId((prev) =>
                    list.some((p) => p._id === prev) ? prev : list[0]?._id || ""
                );
            } else {
                toast.error(data.message || "Failed to load delivery partners");
            }
        } catch (error) {
            const message = error instanceof Error ? error.message : "Something went wrong";
            toast.error(message);
        } finally {
            setLoadingPartners(false);
        }
    };

    useEffect(() => {
        let active = true;
        const load = async () => {
            setLoadingPartners(true);
            try {
                const { data } = await axios.get("/api/order/delivery-partners");
                if (!active) return;
                if (data.success) {
                    if (data.pickupLocation) {
                        setPickupLocation(data.pickupLocation);
                    }
                    const list: DeliveryPartner[] = data.partners || [];
                    setPartners(list);
                    if (list.length > 0) {
                        setSelectedPartnerId((prev) =>
                            list.some((p) => p._id === prev) ? prev : list[0]._id
                        );
                    } else {
                        setSelectedPartnerId("");
                    }
                } else {
                    toast.error(data.message || "Failed to load delivery partners");
                }
            } catch (error) {
                if (!active) return;
                const message = error instanceof Error ? error.message : "Something went wrong";
                toast.error(message);
            } finally {
                if (active) setLoadingPartners(false);
            }
        };

        load();
        return () => {
            active = false;
        };
    }, [axios]);

    const customer =
        typeof order.user === "object" && order.user !== null ? order.user : null;

    const custLat = order.shippingAddress.lat || 27.7172;
    const custLng = order.shippingAddress.lng || 85.324;
    const sellerLat = pickupLocation.lat;
    const sellerLng = pickupLocation.lng;

    const customerCoords: [number, number] = [custLat, custLng];
    const sellerCoords: [number, number] = [sellerLat, sellerLng];

    const selectedPartner = useMemo(
        () => partners.find((p) => p._id === selectedPartnerId) || null,
        [partners, selectedPartnerId]
    );

    const partnersWithinRadius = useMemo(
        () => partners.filter((p) => (p.distanceKm ?? 0) <= nearbyRadiusKm),
        [partners, nearbyRadiusKm]
    );

    const sellerToCustomerKm = useMemo(
        () => calculateDistanceKm(sellerLat, sellerLng, custLat, custLng),
        [sellerLat, sellerLng, custLat, custLng]
    );

    const mapPoints = useMemo<[number, number][]>(() => {
        const pts: [number, number][] = [
            [sellerLat, sellerLng],
            [custLat, custLng],
        ];
        if (mode === "manual") {
            for (const p of partners) {
                if (p.location?.lat && p.location?.lng) {
                    pts.push([p.location.lat, p.location.lng]);
                }
            }
        } else {
            for (const p of partnersWithinRadius) {
                if (p.location?.lat && p.location?.lng) {
                    pts.push([p.location.lat, p.location.lng]);
                }
            }
        }
        return pts;
    }, [sellerLat, sellerLng, custLat, custLng, partners, partnersWithinRadius, mode]);

    const customerFirstName = customer?.name ? customer.name.split(" ")[0] : "";
    const sellerIcon = useMemo(() => sellerMapIcon("Your Store"), []);
    const custIcon = useMemo(
        () => customerMapIcon(customerFirstName ? `Customer: ${customerFirstName}` : "Customer"),
        [customerFirstName]
    );

    const handleConfirmDispatch = async () => {
        if (mode === "manual" && !selectedPartnerId) {
            toast.error("Please select a delivery partner or switch to Automatic mode");
            return;
        }

        setSubmitting(true);
        try {
            const payload =
                mode === "manual"
                    ? {
                          orderId: order._id,
                          status: "Out for Delivery",
                          deliveryMode: "manual",
                          deliveryPartnerId: selectedPartnerId,
                      }
                    : {
                          orderId: order._id,
                          status: "Out for Delivery",
                          deliveryMode: "auto",
                          nearbyRadiusKm,
                      };

            const { data } = await axios.put("/api/order/status", payload);
            if (data.success && data.order) {
                toast.success(data.message || "Order dispatched for delivery");
                onDispatched(data.order);
            } else {
                toast.error(data.message || "Failed to dispatch order");
            }
        } catch (error) {
            const message = error instanceof Error ? error.message : "Something went wrong";
            toast.error(message);
        } finally {
            setSubmitting(false);
        }
    };

    const shortId = order._id.slice(-6).toUpperCase();

    return (
        <>
            <div
                className="fixed inset-0 bg-black/50 backdrop-blur-xs z-50"
                onClick={() => !submitting && onClose()}
            />
            <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 overflow-y-auto">
                <div className="bg-white rounded-2xl border border-app-border shadow-2xl w-full max-w-5xl max-h-[92vh] flex flex-col overflow-hidden animate-fade-in">
                    {/* Header */}
                    <div className="px-5 sm:px-6 py-4 border-b border-app-border flex items-center justify-between gap-3 bg-app-cream/40">
                        <div className="flex items-center gap-3 min-w-0">
                            <div className="size-10 rounded-xl bg-app-green text-white flex-center shrink-0">
                                <TruckIcon className="size-5" />
                            </div>
                            <div className="min-w-0">
                                <h3 className="text-base sm:text-lg font-bold text-zinc-900 truncate">
                                    Out for Delivery — Order #{shortId}
                                </h3>
                                <p className="text-xs text-zinc-500 truncate">
                                    Choose a delivery partner manually or dispatch automatically to nearby partners
                                </p>
                            </div>
                        </div>
                        <button
                            type="button"
                            disabled={submitting}
                            onClick={onClose}
                            aria-label="Close dispatch modal"
                            className="p-1.5 rounded-lg text-zinc-500 hover:bg-zinc-100 hover:text-zinc-900 transition-colors cursor-pointer"
                        >
                            <XIcon className="size-5" />
                        </button>
                    </div>

                    {/* Mode Switcher */}
                    <div className="px-5 sm:px-6 py-3 border-b border-app-border bg-white flex flex-wrap items-center justify-between gap-3">
                        <div className="inline-flex rounded-xl bg-app-cream p-1 border border-app-border">
                            <button
                                type="button"
                                onClick={() => setMode("manual")}
                                className={`px-3.5 py-2 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-all cursor-pointer ${
                                    mode === "manual"
                                        ? "bg-app-green text-white shadow-xs"
                                        : "text-zinc-600 hover:text-zinc-900"
                                }`}
                            >
                                <UserCheckIcon className="size-3.5" />
                                Choose Partner Manually
                            </button>
                            <button
                                type="button"
                                onClick={() => setMode("auto")}
                                className={`px-3.5 py-2 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-all cursor-pointer ${
                                    mode === "auto"
                                        ? "bg-app-green text-white shadow-xs"
                                        : "text-zinc-600 hover:text-zinc-900"
                                }`}
                            >
                                <RadioIcon className="size-3.5" />
                                Automatic (Nearby Partners)
                            </button>
                        </div>

                        <div className="flex items-center gap-3 text-xs text-zinc-600">
                            <span className="font-semibold text-zinc-900">
                                {currency}
                                {order.total.toFixed(2)}
                            </span>
                            <span>•</span>
                            <span className="inline-flex items-center gap-1">
                                <NavigationIcon className="size-3.5 text-app-orange" />
                                {sellerToCustomerKm} km to customer
                            </span>
                        </div>
                    </div>

                    {/* Main Body: Map + Controls */}
                    <div className="flex-1 overflow-y-auto grid grid-cols-1 lg:grid-cols-12">
                        {/* Map Column */}
                        <div className="lg:col-span-7 p-4 sm:p-5 flex flex-col gap-3 border-b lg:border-b-0 lg:border-r border-app-border">
                            {/* Scoped Map Legend */}
                            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                                <div className="flex flex-wrap items-center gap-3">
                                    <span className="inline-flex items-center gap-1.5 font-medium text-zinc-700">
                                        <span className="size-2.5 rounded-full bg-green-800" />
                                        Seller Pickup
                                    </span>
                                    <span className="inline-flex items-center gap-1.5 font-medium text-zinc-700">
                                        <span className="size-2.5 rounded-full bg-orange-600" />
                                        Customer (#{shortId} only)
                                    </span>
                                    <span className="inline-flex items-center gap-1.5 font-medium text-zinc-700">
                                        <span className="size-2.5 rounded-full bg-blue-600" />
                                        Active Delivery Partners ({partners.length})
                                    </span>
                                </div>
                            </div>

                            {/* Leaflet Map */}
                            <div className="h-72 sm:h-96 rounded-xl overflow-hidden border border-app-border relative z-0">
                                <MapContainer
                                    center={sellerCoords}
                                    zoom={13}
                                    className="h-full w-full"
                                >
                                    <TileLayer
                                        attribution="&copy; OpenStreetMap contributors"
                                        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                                    />
                                    <MapBoundsHelper points={mapPoints} />

                                    {/* Automatic mode broadcast radius around seller */}
                                    {mode === "auto" && (
                                        <Circle
                                            center={sellerCoords}
                                            radius={nearbyRadiusKm * 1000}
                                            pathOptions={{
                                                color: "#166534",
                                                fillColor: "#16a34a",
                                                fillOpacity: 0.08,
                                                weight: 1.5,
                                                dashArray: "6 6",
                                            }}
                                        />
                                    )}

                                    {/* Seller Pickup Marker */}
                                    <Marker position={sellerCoords} icon={sellerIcon}>
                                        <Popup>
                                            <div className="text-xs">
                                                <p className="font-bold text-green-800">
                                                    {pickupLocation.shopName}
                                                </p>
                                                <p className="text-zinc-600">{pickupLocation.address}</p>
                                                <p className="text-[10px] text-zinc-400 mt-0.5">
                                                    Pickup Location
                                                </p>
                                            </div>
                                        </Popup>
                                    </Marker>

                                    {/* Specific Order's Customer Marker ONLY */}
                                    <Marker position={customerCoords} icon={custIcon}>
                                        <Popup>
                                            <div className="text-xs">
                                                <p className="font-bold text-orange-700">
                                                    {customer?.name || "Customer"} (Order #{shortId})
                                                </p>
                                                <p className="text-zinc-600">
                                                    {order.shippingAddress.address},{" "}
                                                    {order.shippingAddress.city}
                                                </p>
                                                <p className="text-[10px] text-zinc-400 mt-0.5">
                                                    Dropoff Location ({sellerToCustomerKm} km from store)
                                                </p>
                                            </div>
                                        </Popup>
                                    </Marker>

                                    {/* Nearest Delivery Partner Markers */}
                                    {partners.map((partner) => {
                                        const lat = partner.location?.lat ?? 27.7172;
                                        const lng = partner.location?.lng ?? 85.324;
                                        const isSelected =
                                            mode === "manual" && partner._id === selectedPartnerId;
                                        const icon = riderMapIcon(
                                            `${partner.name.split(" ")[0]} · ${partner.distanceKm ?? 0}km`,
                                            isSelected
                                        );

                                        return (
                                            <Marker
                                                key={partner._id}
                                                position={[lat, lng]}
                                                icon={icon}
                                                eventHandlers={{
                                                    click: () => {
                                                        if (mode === "manual") {
                                                            setSelectedPartnerId(partner._id);
                                                        }
                                                    },
                                                }}
                                            >
                                                <Popup>
                                                    <div className="text-xs space-y-1">
                                                        <p className="font-bold text-zinc-900">
                                                            {partner.name}
                                                        </p>
                                                        <p className="text-zinc-600 capitalize">
                                                            {partner.vehicleType} •{" "}
                                                            {partner.distanceKm ?? 0} km from store
                                                        </p>
                                                        {partner.phone && (
                                                            <p className="text-zinc-500">{partner.phone}</p>
                                                        )}
                                                        {mode === "manual" && (
                                                            <button
                                                                type="button"
                                                                onClick={() =>
                                                                    setSelectedPartnerId(partner._id)
                                                                }
                                                                className="mt-1 px-2.5 py-1 rounded bg-app-green text-white text-[11px] font-semibold"
                                                            >
                                                                {isSelected ? "Selected" : "Select Partner"}
                                                            </button>
                                                        )}
                                                    </div>
                                                </Popup>
                                            </Marker>
                                        );
                                    })}

                                    {/* Route Line: Seller -> Customer */}
                                    <Polyline
                                        positions={[sellerCoords, customerCoords]}
                                        pathOptions={{
                                            color: "#ea580c",
                                            weight: 3,
                                            dashArray: "6 6",
                                        }}
                                    />

                                    {/* Route Line: Selected Partner -> Seller in Manual Mode */}
                                    {mode === "manual" &&
                                        selectedPartner?.location?.lat &&
                                        selectedPartner?.location?.lng && (
                                            <Polyline
                                                positions={[
                                                    [
                                                        selectedPartner.location.lat,
                                                        selectedPartner.location.lng,
                                                    ],
                                                    sellerCoords,
                                                ]}
                                                pathOptions={{
                                                    color: "#0f766e",
                                                    weight: 3,
                                                    dashArray: "4 6",
                                                }}
                                            />
                                        )}
                                </MapContainer>
                            </div>

                            {/* Specific Order Pickup & Dropoff Strip */}
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                                <div className="p-3 rounded-xl bg-green-50/70 border border-green-200/70 flex items-start gap-2">
                                    <StoreIcon className="size-4 text-green-700 shrink-0 mt-0.5" />
                                    <div className="min-w-0">
                                        <p className="font-semibold text-green-900 truncate">
                                            Pickup: {pickupLocation.shopName}
                                        </p>
                                        <p className="text-green-800/80 truncate">
                                            {pickupLocation.address}
                                        </p>
                                    </div>
                                </div>
                                <div className="p-3 rounded-xl bg-orange-50/70 border border-orange-200/70 flex items-start gap-2">
                                    <MapPinIcon className="size-4 text-orange-600 shrink-0 mt-0.5" />
                                    <div className="min-w-0">
                                        <p className="font-semibold text-orange-900 truncate">
                                            Customer: {customer?.name || "Customer"}
                                        </p>
                                        <p className="text-orange-800/80 truncate">
                                            {order.shippingAddress.address},{" "}
                                            {order.shippingAddress.city}
                                        </p>
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* Right Column: Partner List or Auto Dispatch Controls */}
                        <div className="lg:col-span-5 p-4 sm:p-5 flex flex-col">
                            {mode === "manual" ? (
                                <>
                                    <div className="mb-3 flex items-start justify-between gap-2">
                                        <div>
                                            <h4 className="text-sm font-bold text-zinc-900">
                                                Active Delivery Partners
                                            </h4>
                                            <p className="text-xs text-zinc-500 mt-0.5">
                                                Only riders currently marked <strong>Active</strong> on the delivery portal appear here. Selected rider can accept or reject.
                                            </p>
                                        </div>
                                        <button
                                            type="button"
                                            disabled={loadingPartners}
                                            onClick={fetchNearestPartners}
                                            className="p-1.5 rounded-lg border border-app-border text-zinc-500 hover:text-app-green hover:border-app-green transition-colors cursor-pointer disabled:opacity-50 shrink-0"
                                            title="Refresh active delivery partners"
                                        >
                                            <RefreshCwIcon
                                                className={`size-3.5 ${loadingPartners ? "animate-spin" : ""}`}
                                            />
                                        </button>
                                    </div>

                                    {loadingPartners ? (
                                        <div className="flex-1 flex items-center justify-center py-12 text-zinc-500 text-xs gap-2">
                                            <Loader2Icon className="size-4 animate-spin text-app-green" />
                                            Finding nearest delivery partners...
                                        </div>
                                    ) : partners.length === 0 ? (
                                        <div className="flex-1 flex flex-col items-center justify-center text-center py-10 px-4 bg-app-cream/40 rounded-xl border border-dashed border-app-border">
                                            <TruckIcon className="size-8 text-zinc-400 mb-2" />
                                            <p className="text-sm font-semibold text-zinc-800">
                                                No active delivery partners right now
                                            </p>
                                            <p className="text-xs text-zinc-500 mt-1 mb-3">
                                                Only delivery partners who are set to Active on the Delivery Portal are visible here. Refresh or switch to Automatic mode.
                                            </p>
                                            <button
                                                type="button"
                                                onClick={() => setMode("auto")}
                                                className="px-3.5 py-1.5 rounded-lg bg-app-green text-white text-xs font-semibold cursor-pointer"
                                            >
                                                Switch to Automatic
                                            </button>
                                        </div>
                                    ) : (
                                        <div className="space-y-2.5 overflow-y-auto max-h-96 pr-1">
                                            {partners.map((partner, idx) => {
                                                const isSelected = partner._id === selectedPartnerId;
                                                return (
                                                    <button
                                                        key={partner._id}
                                                        type="button"
                                                        onClick={() =>
                                                            setSelectedPartnerId(partner._id)
                                                        }
                                                        className={`w-full text-left p-3.5 rounded-xl border transition-all cursor-pointer ${
                                                            isSelected
                                                                ? "border-app-green bg-app-green/5 ring-2 ring-app-green/15"
                                                                : "border-app-border hover:border-app-green/50 bg-white"
                                                        }`}
                                                    >
                                                        <div className="flex items-start justify-between gap-2">
                                                            <div className="flex items-center gap-2.5 min-w-0">
                                                                <div
                                                                    className={`size-9 rounded-lg flex-center font-bold text-xs shrink-0 ${
                                                                        isSelected
                                                                            ? "bg-app-green text-white"
                                                                            : "bg-app-cream text-app-green"
                                                                    }`}
                                                                >
                                                                    {partner.name
                                                                        .charAt(0)
                                                                        .toUpperCase()}
                                                                </div>
                                                                <div className="min-w-0">
                                                                    <div className="flex items-center gap-1.5 flex-wrap">
                                                                        <p className="text-sm font-semibold text-zinc-900 truncate">
                                                                            {partner.name}
                                                                        </p>
                                                                        {idx === 0 && (
                                                                            <span className="px-1.5 py-0.5 rounded bg-green-100 text-green-700 text-[10px] font-semibold">
                                                                                Nearest
                                                                            </span>
                                                                        )}
                                                                    </div>
                                                                    <div className="flex items-center gap-2 text-[11px] text-zinc-500 mt-0.5">
                                                                        <span className="inline-flex items-center gap-1 capitalize">
                                                                            {partner.vehicleType ===
                                                                            "car" ? (
                                                                                <CarIcon className="size-3" />
                                                                            ) : (
                                                                                <BikeIcon className="size-3" />
                                                                            )}
                                                                            {partner.vehicleType}
                                                                        </span>
                                                                        {partner.phone && (
                                                                            <span className="inline-flex items-center gap-0.5">
                                                                                <PhoneIcon className="size-3" />
                                                                                {partner.phone}
                                                                            </span>
                                                                        )}
                                                                    </div>
                                                                </div>
                                                            </div>

                                                            <div className="text-right shrink-0">
                                                                <p className="text-xs font-bold text-app-green">
                                                                    {partner.distanceKm ?? 0} km
                                                                </p>
                                                                <p className="text-[10px] text-zinc-400">
                                                                    {partner.activeDeliveries
                                                                        ? `${partner.activeDeliveries} active`
                                                                        : "Available"}
                                                                </p>
                                                            </div>
                                                        </div>

                                                        <div className="mt-2 flex items-center justify-between gap-2 text-[11px]">
                                                            <span
                                                                className={`inline-flex items-center gap-1 min-w-0 ${
                                                                    partner.hasLiveLocation
                                                                        ? "text-green-700 font-medium"
                                                                        : "text-zinc-400"
                                                                }`}
                                                            >
                                                                <span
                                                                    className={`size-1.5 rounded-full shrink-0 ${
                                                                        partner.hasLiveLocation
                                                                            ? "bg-green-500"
                                                                            : "bg-zinc-300"
                                                                    }`}
                                                                />
                                                                <span className="truncate">
                                                                    {partner.location?.address ||
                                                                        (partner.hasLiveLocation
                                                                            ? "Live GPS location"
                                                                            : "Kathmandu area")}
                                                                </span>
                                                            </span>
                                                            {isSelected && (
                                                                <span className="inline-flex items-center gap-1 text-app-green font-semibold shrink-0">
                                                                    <CheckCircle2Icon className="size-3.5" />
                                                                    Selected
                                                                </span>
                                                            )}
                                                        </div>
                                                    </button>
                                                );
                                            })}
                                        </div>
                                    )}
                                </>
                            ) : (
                                <div className="space-y-4">
                                    <div>
                                        <h4 className="text-sm font-bold text-zinc-900">
                                            Automatic Nearby Dispatch
                                        </h4>
                                        <p className="text-xs text-zinc-500 mt-1 leading-relaxed">
                                            When you switch this order to{" "}
                                            <strong className="text-zinc-800">
                                                Out for Delivery
                                            </strong>{" "}
                                            automatically, delivery partners in your nearby radius
                                            will see this order on their dashboard, view{" "}
                                            <strong className="text-zinc-800">
                                                only your pickup location and this customer&apos;s
                                                delivery location
                                            </strong>{" "}
                                            on the map, and accept it to deliver.
                                        </p>
                                    </div>

                                    {/* Nearby Radius Picker */}
                                    <div className="p-4 rounded-xl bg-app-cream/50 border border-app-border space-y-2.5">
                                        <label className="block text-xs font-semibold text-zinc-800">
                                            Nearby Partner Radius
                                        </label>
                                        <div className="flex flex-wrap gap-2">
                                            {RADIUS_OPTIONS.map((r) => (
                                                <button
                                                    key={r}
                                                    type="button"
                                                    onClick={() => setNearbyRadiusKm(r)}
                                                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                                                        nearbyRadiusKm === r
                                                            ? "bg-app-green text-white border-app-green"
                                                            : "bg-white text-zinc-700 border-app-border hover:border-app-green"
                                                    }`}
                                                >
                                                    {r} km
                                                </button>
                                            ))}
                                        </div>
                                        <p className="text-[11px] text-zinc-600 pt-1">
                                            {loadingPartners ? (
                                                "Checking nearby partners..."
                                            ) : (
                                                <>
                                                    <strong className="text-app-green">
                                                        {partnersWithinRadius.length}
                                                    </strong>{" "}
                                                    active delivery partner
                                                    {partnersWithinRadius.length === 1 ? "" : "s"}{" "}
                                                    currently within {nearbyRadiusKm} km of your
                                                    store.
                                                </>
                                            )}
                                        </p>
                                    </div>

                                    <div className="p-3.5 rounded-xl bg-blue-50/70 border border-blue-200/70 text-xs text-blue-900 space-y-1">
                                        <p className="font-semibold">How automatic acceptance works:</p>
                                        <ul className="list-disc pl-4 space-y-1 text-blue-800/90 text-[11px]">
                                            <li>Nearby delivery partners receive an instant alert.</li>
                                            <li>
                                                First partner to click <strong>Accept Order</strong>{" "}
                                                is assigned automatically.
                                            </li>
                                            <li>
                                                Both you and the customer get notified once accepted.
                                            </li>
                                        </ul>
                                    </div>
                                </div>
                            )}
                        </div>
                    </div>

                    {/* Footer */}
                    <div className="px-5 sm:px-6 py-4 border-t border-app-border bg-zinc-50/70 flex flex-wrap items-center justify-between gap-3">
                        <p className="text-xs text-zinc-500">
                            {mode === "manual"
                                ? selectedPartner
                                    ? `Will send delivery request to ${selectedPartner.name} (${selectedPartner.distanceKm ?? 0} km away) to accept or reject`
                                    : "Select an active delivery partner to send request"
                                : `Will notify active nearby partners within ${nearbyRadiusKm} km`}
                        </p>
                        <div className="flex items-center gap-2.5">
                            <button
                                type="button"
                                disabled={submitting}
                                onClick={onClose}
                                className="px-4 py-2 rounded-xl border border-app-border bg-white hover:bg-app-cream text-xs font-semibold text-zinc-700 transition-colors cursor-pointer disabled:opacity-50"
                            >
                                Cancel
                            </button>
                            <button
                                type="button"
                                disabled={
                                    submitting || (mode === "manual" && !selectedPartnerId)
                                }
                                onClick={handleConfirmDispatch}
                                className="px-5 py-2 rounded-xl bg-app-green hover:bg-app-green-light text-white text-xs font-semibold flex items-center gap-2 transition-colors cursor-pointer disabled:opacity-50"
                            >
                                {submitting ? (
                                    <>
                                        <Loader2Icon className="size-3.5 animate-spin" />
                                        Dispatching...
                                    </>
                                ) : mode === "manual" ? (
                                    <>
                                        <UserCheckIcon className="size-3.5" />
                                        Send Assignment Request
                                    </>
                                ) : (
                                    <>
                                        <RadioIcon className="size-3.5" />
                                        Dispatch Automatically
                                    </>
                                )}
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        </>
    );
}
