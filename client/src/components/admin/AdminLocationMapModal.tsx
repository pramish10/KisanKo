import { useEffect, useMemo, useState } from "react";
import {
    ClockIcon,
    MapPinIcon,
    NavigationIcon,
    PhoneIcon,
    RefreshCwIcon,
    StoreIcon,
    TruckIcon,
    UserIcon,
    XIcon,
} from "lucide-react";
import { MapContainer, Marker, Polyline, Popup, TileLayer, useMap } from "react-leaflet";
import "leaflet/dist/leaflet.css";
import type { Order } from "../../types";
import {
    calculateDistanceKm,
    customerMapIcon,
    riderMapIcon,
    sellerMapIcon,
} from "../../utils/mapIcons";
import MapBoundsHelper from "../MapBoundsHelper";

export interface AdminMapPoint {
    id: string;
    label: string;
    address: string;
    lat: number;
    lng: number;
    updatedAt?: string | null;
    isDefault?: boolean;
}

export type AdminLocationMapTarget =
    | {
          kind: "person";
          role: "customer" | "seller" | "delivery";
          name: string;
          subtitle?: string;
          phone?: string;
          isAvailable?: boolean;
          points: AdminMapPoint[];
      }
    | {
          kind: "order";
          order: Order;
      };

interface AdminLocationMapModalProps {
    target: AdminLocationMapTarget | null;
    onClose: () => void;
    onRefresh?: () => Promise<void> | void;
    refreshing?: boolean;
}

function FocusPointHelper({ coords }: { coords: [number, number] | null }) {
    const map = useMap();
    useEffect(() => {
        if (!coords) return;
        map.flyTo(coords, 15, { duration: 0.6 });
    }, [coords, map]);
    return null;
}

const isValidCoord = (lat?: number, lng?: number) =>
    typeof lat === "number" &&
    typeof lng === "number" &&
    Number.isFinite(lat) &&
    Number.isFinite(lng) &&
    !(lat === 0 && lng === 0);

export default function AdminLocationMapModal({
    target,
    onClose,
    onRefresh,
    refreshing = false,
}: AdminLocationMapModalProps) {
    const [focusedCoords, setFocusedCoords] = useState<[number, number] | null>(null);

    useEffect(() => {
        if (!target) return;
        const onKeyDown = (e: KeyboardEvent) => {
            if (e.key === "Escape") onClose();
        };
        window.addEventListener("keydown", onKeyDown);
        return () => window.removeEventListener("keydown", onKeyDown);
    }, [target, onClose]);

    const orderViewData = useMemo(() => {
        if (!target || target.kind !== "order") return null;
        const { order } = target;
        const customer =
            typeof order.user === "object" && order.user !== null ? order.user : null;

        const sellerLat = isValidCoord(order.pickupLocation?.lat, order.pickupLocation?.lng)
            ? order.pickupLocation!.lat
            : 27.7215;
        const sellerLng = isValidCoord(order.pickupLocation?.lat, order.pickupLocation?.lng)
            ? order.pickupLocation!.lng
            : 85.3208;
        const custLat = isValidCoord(order.shippingAddress.lat, order.shippingAddress.lng)
            ? order.shippingAddress.lat
            : 27.7172;
        const custLng = isValidCoord(order.shippingAddress.lat, order.shippingAddress.lng)
            ? order.shippingAddress.lng
            : 85.324;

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

        const sellerCoords: [number, number] = [sellerLat, sellerLng];
        const customerCoords: [number, number] = [custLat, custLng];
        const boundsPoints: [number, number][] = [sellerCoords, customerCoords];
        if (riderCoords) boundsPoints.push(riderCoords);

        return {
            shortId: order._id.slice(-6).toUpperCase(),
            customerName: customer?.name || "Customer",
            customerPhone: customer?.phone || "",
            shopName: order.pickupLocation?.shopName || "KisanKo Store",
            pickupAddress: order.pickupLocation?.address || "Lazimpat Road, Kathmandu 44600",
            pickupPhone: order.pickupLocation?.phone || "",
            sellerCoords,
            customerCoords,
            riderCoords,
            boundsPoints,
            storeToCustomerKm: calculateDistanceKm(sellerLat, sellerLng, custLat, custLng),
            riderToStoreKm: riderCoords
                ? calculateDistanceKm(riderCoords[0], riderCoords[1], sellerLat, sellerLng)
                : null,
        };
    }, [target]);

    if (!target) return null;

    if (target.kind === "order" && orderViewData) {
        const { order } = target;
        const sellerIcon = sellerMapIcon(orderViewData.shopName);
        const custIcon = customerMapIcon(orderViewData.customerName.split(" ")[0] || "Customer");
        const riderIcon = order.deliveryPartner
            ? riderMapIcon(order.deliveryPartner.name, true)
            : null;

        return (
            <>
                <div
                    className="fixed inset-0 bg-black/45 backdrop-blur-xs z-50"
                    onClick={onClose}
                />
                <div className="fixed inset-0 z-50 flex-center p-4 pointer-events-none">
                    <div
                        role="dialog"
                        aria-modal="true"
                        aria-label={`Order ${orderViewData.shortId} live map`}
                        className="pointer-events-auto bg-white rounded-2xl w-full max-w-4xl max-h-[90vh] flex flex-col border border-app-border shadow-xl overflow-hidden animate-fade-in"
                    >
                        <div className="px-6 py-4 border-b border-app-border flex items-center justify-between gap-3 bg-app-cream/40">
                            <div className="min-w-0">
                                <h2 className="text-base sm:text-lg font-bold text-zinc-900 truncate">
                                    Live Order Map — #{orderViewData.shortId}
                                </h2>
                                <p className="text-xs text-zinc-500 mt-0.5">
                                    Status: <strong className="text-zinc-800">{order.status}</strong> •{" "}
                                    {orderViewData.storeToCustomerKm} km seller to customer
                                </p>
                            </div>
                            <div className="flex items-center gap-2 shrink-0">
                                {onRefresh && (
                                    <button
                                        type="button"
                                        disabled={refreshing}
                                        onClick={onRefresh}
                                        className="px-3 py-1.5 rounded-lg border border-app-border bg-white text-xs font-semibold text-zinc-700 hover:border-app-green hover:text-app-green inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                                    >
                                        <RefreshCwIcon
                                            className={`size-3.5 ${refreshing ? "animate-spin" : ""}`}
                                        />
                                        Refresh
                                    </button>
                                )}
                                <button
                                    type="button"
                                    onClick={onClose}
                                    aria-label="Close map modal"
                                    className="p-1.5 rounded-lg text-zinc-500 hover:bg-white hover:text-zinc-900 cursor-pointer"
                                >
                                    <XIcon className="size-5" />
                                </button>
                            </div>
                        </div>

                        <div className="p-5 overflow-y-auto space-y-4">
                            <div className="flex flex-wrap items-center gap-4 text-xs text-zinc-600">
                                <span className="inline-flex items-center gap-1.5 font-medium">
                                    <span className="size-2.5 rounded-full bg-green-800" />
                                    Seller Pickup ({orderViewData.shopName})
                                </span>
                                <span className="inline-flex items-center gap-1.5 font-medium">
                                    <span className="size-2.5 rounded-full bg-orange-600" />
                                    Customer ({orderViewData.customerName})
                                </span>
                                {order.deliveryPartner && orderViewData.riderCoords && (
                                    <span className="inline-flex items-center gap-1.5 font-medium text-teal-800">
                                        <span className="size-2.5 rounded-full bg-teal-600 animate-pulse" />
                                        Rider ({order.deliveryPartner.name})
                                    </span>
                                )}
                            </div>

                            <div className="h-80 sm:h-96 rounded-xl overflow-hidden border border-app-border relative z-0">
                                <MapContainer
                                    center={orderViewData.sellerCoords}
                                    zoom={13}
                                    className="h-full w-full"
                                >
                                    <TileLayer
                                        attribution="&copy; OpenStreetMap contributors"
                                        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                                    />
                                    <MapBoundsHelper points={orderViewData.boundsPoints} />
                                    <FocusPointHelper coords={focusedCoords} />

                                    <Marker position={orderViewData.sellerCoords} icon={sellerIcon}>
                                        <Popup>
                                            <div className="text-xs">
                                                <p className="font-bold text-green-800">
                                                    Seller: {orderViewData.shopName}
                                                </p>
                                                <p className="text-zinc-600">
                                                    {orderViewData.pickupAddress}
                                                </p>
                                            </div>
                                        </Popup>
                                    </Marker>

                                    <Marker position={orderViewData.customerCoords} icon={custIcon}>
                                        <Popup>
                                            <div className="text-xs">
                                                <p className="font-bold text-orange-700">
                                                    Customer: {orderViewData.customerName}
                                                </p>
                                                <p className="text-zinc-600">
                                                    {order.shippingAddress.address},{" "}
                                                    {order.shippingAddress.city}
                                                </p>
                                            </div>
                                        </Popup>
                                    </Marker>

                                    {order.deliveryPartner &&
                                        orderViewData.riderCoords &&
                                        riderIcon && (
                                            <>
                                                <Marker
                                                    position={orderViewData.riderCoords}
                                                    icon={riderIcon}
                                                >
                                                    <Popup>
                                                        <div className="text-xs">
                                                            <p className="font-bold text-teal-800">
                                                                Rider: {order.deliveryPartner.name}
                                                            </p>
                                                            <p className="text-zinc-600 capitalize">
                                                                {order.deliveryPartner.vehicleType}
                                                                {order.liveLocation?.updatedAt
                                                                    ? ` • Updated ${new Date(order.liveLocation.updatedAt).toLocaleTimeString()}`
                                                                    : ""}
                                                            </p>
                                                        </div>
                                                    </Popup>
                                                </Marker>
                                                <Polyline
                                                    positions={[
                                                        orderViewData.riderCoords,
                                                        orderViewData.sellerCoords,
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
                                            orderViewData.sellerCoords,
                                            orderViewData.customerCoords,
                                        ]}
                                        pathOptions={{
                                            color: "#ea580c",
                                            weight: 3.5,
                                            dashArray: "6 6",
                                        }}
                                    />
                                </MapContainer>
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
                                <button
                                    type="button"
                                    onClick={() => setFocusedCoords(orderViewData.sellerCoords)}
                                    className="text-left p-3.5 rounded-xl bg-green-50/70 border border-green-200 hover:border-green-400 transition-colors cursor-pointer space-y-1"
                                >
                                    <p className="font-bold text-green-800 flex items-center gap-1.5">
                                        <StoreIcon className="size-3.5" />
                                        Seller Pickup
                                    </p>
                                    <p className="font-semibold text-zinc-900">
                                        {orderViewData.shopName}
                                    </p>
                                    <p className="text-zinc-600">{orderViewData.pickupAddress}</p>
                                </button>

                                <button
                                    type="button"
                                    onClick={() => setFocusedCoords(orderViewData.customerCoords)}
                                    className="text-left p-3.5 rounded-xl bg-orange-50/70 border border-orange-200 hover:border-orange-400 transition-colors cursor-pointer space-y-1"
                                >
                                    <p className="font-bold text-orange-800 flex items-center gap-1.5">
                                        <MapPinIcon className="size-3.5" />
                                        Customer Dropoff
                                    </p>
                                    <p className="font-semibold text-zinc-900">
                                        {orderViewData.customerName}
                                    </p>
                                    <p className="text-zinc-600">
                                        {order.shippingAddress.address}, {order.shippingAddress.city}
                                    </p>
                                </button>

                                <button
                                    type="button"
                                    disabled={!orderViewData.riderCoords}
                                    onClick={() =>
                                        orderViewData.riderCoords &&
                                        setFocusedCoords(orderViewData.riderCoords)
                                    }
                                    className="text-left p-3.5 rounded-xl bg-teal-50/70 border border-teal-200 hover:border-teal-400 transition-colors cursor-pointer disabled:opacity-60 disabled:cursor-default space-y-1"
                                >
                                    <p className="font-bold text-teal-800 flex items-center gap-1.5">
                                        <TruckIcon className="size-3.5" />
                                        Delivery Partner
                                    </p>
                                    {order.deliveryPartner ? (
                                        <>
                                            <p className="font-semibold text-zinc-900">
                                                {order.deliveryPartner.name}
                                            </p>
                                            <p className="text-zinc-600 capitalize">
                                                {order.deliveryPartner.vehicleType}
                                                {orderViewData.riderToStoreKm !== null
                                                    ? ` • ${orderViewData.riderToStoreKm} km to store`
                                                    : ""}
                                            </p>
                                        </>
                                    ) : (
                                        <p className="text-zinc-500">No rider assigned yet</p>
                                    )}
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            </>
        );
    }

    // Person mode: customer, seller, or delivery partner
    if (target.kind !== "person") return null;

    const validPoints = target.points.filter((p) => isValidCoord(p.lat, p.lng));
    const mapPoints: [number, number][] = validPoints.map((p) => [p.lat, p.lng]);
    const defaultCenter: [number, number] = mapPoints[0] || [27.7172, 85.324];

    const RoleIcon =
        target.role === "seller"
            ? StoreIcon
            : target.role === "delivery"
              ? TruckIcon
              : UserIcon;
    const roleLabel =
        target.role === "seller"
            ? "Seller Store"
            : target.role === "delivery"
              ? "Delivery Partner"
              : "Customer";

    return (
        <>
            <div
                className="fixed inset-0 bg-black/45 backdrop-blur-xs z-50"
                onClick={onClose}
            />
            <div className="fixed inset-0 z-50 flex-center p-4 pointer-events-none">
                <div
                    role="dialog"
                    aria-modal="true"
                    aria-label={`${target.name} location map`}
                    className="pointer-events-auto bg-white rounded-2xl w-full max-w-3xl max-h-[90vh] flex flex-col border border-app-border shadow-xl overflow-hidden animate-fade-in"
                >
                    <div className="px-6 py-4 border-b border-app-border flex items-center justify-between gap-3 bg-app-cream/40">
                        <div className="flex items-center gap-3 min-w-0">
                            <div className="size-10 rounded-xl bg-app-green text-white flex-center shrink-0">
                                <RoleIcon className="size-5" />
                            </div>
                            <div className="min-w-0">
                                <div className="flex items-center gap-2 flex-wrap">
                                    <h2 className="text-base sm:text-lg font-bold text-zinc-900 truncate">
                                        {target.name}
                                    </h2>
                                    <span className="px-2 py-0.5 rounded-full bg-app-green/10 text-app-green text-[11px] font-semibold">
                                        {roleLabel}
                                    </span>
                                    {target.role === "delivery" &&
                                        typeof target.isAvailable === "boolean" && (
                                            <span
                                                className={`px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                                                    target.isAvailable
                                                        ? "bg-green-100 text-green-700"
                                                        : "bg-zinc-200 text-zinc-700"
                                                }`}
                                            >
                                                {target.isAvailable ? "Active Rider" : "Inactive Rider"}
                                            </span>
                                        )}
                                </div>
                                {target.subtitle && (
                                    <p className="text-xs text-zinc-500 truncate mt-0.5">
                                        {target.subtitle}
                                    </p>
                                )}
                            </div>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                            {onRefresh && (
                                <button
                                    type="button"
                                    disabled={refreshing}
                                    onClick={onRefresh}
                                    className="px-3 py-1.5 rounded-lg border border-app-border bg-white text-xs font-semibold text-zinc-700 hover:border-app-green hover:text-app-green inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                                >
                                    <RefreshCwIcon
                                        className={`size-3.5 ${refreshing ? "animate-spin" : ""}`}
                                    />
                                    Refresh
                                </button>
                            )}
                            <button
                                type="button"
                                onClick={onClose}
                                aria-label="Close map modal"
                                className="p-1.5 rounded-lg text-zinc-500 hover:bg-white hover:text-zinc-900 cursor-pointer"
                            >
                                <XIcon className="size-5" />
                            </button>
                        </div>
                    </div>

                    <div className="p-5 overflow-y-auto space-y-4">
                        {validPoints.length === 0 ? (
                            <div className="py-12 text-center bg-app-cream/40 rounded-xl border border-dashed border-app-border">
                                <MapPinIcon className="size-10 text-zinc-300 mx-auto mb-2" />
                                <p className="text-sm font-semibold text-zinc-800">
                                    No coordinates available yet
                                </p>
                                <p className="text-xs text-zinc-500 mt-1">
                                    This {roleLabel.toLowerCase()} has not saved a map location yet.
                                </p>
                            </div>
                        ) : (
                            <>
                                <div className="h-80 rounded-xl overflow-hidden border border-app-border relative z-0">
                                    <MapContainer
                                        center={defaultCenter}
                                        zoom={14}
                                        className="h-full w-full"
                                    >
                                        <TileLayer
                                            attribution="&copy; OpenStreetMap contributors"
                                            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                                        />
                                        {mapPoints.length > 1 && (
                                            <MapBoundsHelper points={mapPoints} />
                                        )}
                                        <FocusPointHelper coords={focusedCoords} />

                                        {validPoints.map((pt) => {
                                            const icon =
                                                target.role === "seller"
                                                    ? sellerMapIcon(pt.label)
                                                    : target.role === "delivery"
                                                      ? riderMapIcon(pt.label, true)
                                                      : customerMapIcon(pt.label);
                                            return (
                                                <Marker
                                                    key={pt.id}
                                                    position={[pt.lat, pt.lng]}
                                                    icon={icon}
                                                >
                                                    <Popup>
                                                        <div className="text-xs space-y-0.5">
                                                            <p className="font-bold text-zinc-900">
                                                                {pt.label}
                                                            </p>
                                                            <p className="text-zinc-600">
                                                                {pt.address}
                                                            </p>
                                                            <p className="text-[10px] font-mono text-zinc-400">
                                                                {pt.lat.toFixed(5)},{" "}
                                                                {pt.lng.toFixed(5)}
                                                            </p>
                                                        </div>
                                                    </Popup>
                                                </Marker>
                                            );
                                        })}
                                    </MapContainer>
                                </div>

                                <div className="space-y-2">
                                    {validPoints.map((pt) => (
                                        <button
                                            key={pt.id}
                                            type="button"
                                            onClick={() => setFocusedCoords([pt.lat, pt.lng])}
                                            className="w-full text-left p-3.5 rounded-xl border border-app-border hover:border-app-green bg-app-cream/30 hover:bg-app-cream/60 transition-colors flex flex-wrap items-center justify-between gap-2 cursor-pointer"
                                        >
                                            <div className="space-y-0.5 min-w-0">
                                                <div className="flex items-center gap-2">
                                                    <span className="text-xs font-bold text-app-green">
                                                        {pt.label}
                                                    </span>
                                                    {pt.isDefault && (
                                                        <span className="px-1.5 py-0.5 rounded-full bg-green-100 text-green-700 text-[10px] font-semibold">
                                                            Default
                                                        </span>
                                                    )}
                                                </div>
                                                <p className="text-xs text-zinc-700">{pt.address}</p>
                                                <div className="flex items-center gap-3 text-[11px] text-zinc-400">
                                                    <span className="font-mono">
                                                        {pt.lat.toFixed(5)}, {pt.lng.toFixed(5)}
                                                    </span>
                                                    {pt.updatedAt && (
                                                        <span className="inline-flex items-center gap-1">
                                                            <ClockIcon className="size-3" />
                                                            Updated{" "}
                                                            {new Date(pt.updatedAt).toLocaleString()}
                                                        </span>
                                                    )}
                                                </div>
                                            </div>
                                            <span className="inline-flex items-center gap-1 text-xs font-semibold text-app-green shrink-0">
                                                <NavigationIcon className="size-3.5" />
                                                Focus
                                            </span>
                                        </button>
                                    ))}
                                </div>

                                {target.phone && (
                                    <div className="flex items-center gap-2 text-xs text-zinc-600 pt-1">
                                        <PhoneIcon className="size-3.5 text-app-green" />
                                        <a
                                            href={`tel:${target.phone}`}
                                            className="font-medium hover:underline"
                                        >
                                            {target.phone}
                                        </a>
                                    </div>
                                )}
                            </>
                        )}
                    </div>
                </div>
            </div>
        </>
    );
}
