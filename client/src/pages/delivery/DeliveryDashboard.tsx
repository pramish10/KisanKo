import { useCallback, useEffect, useRef, useState } from "react";
import {
    MapPinIcon,
    NavigationIcon,
    PackageIcon,
    RadioIcon,
    RefreshCwIcon,
    TruckIcon,
} from "lucide-react";
import toast from "react-hot-toast";
import OtpModal from "../../components/Delivery/OtpModal";
import CancelModal from "../../components/Delivery/CancelModal";
import DeliveryOrderCard from "../../components/Delivery/DeliveryOrderCard";
import SetPartnerLocationModal from "../../components/Delivery/SetPartnerLocationModal";
import Loading from "../../components/Loading";
import { normalizeBackendOrder, useAppContext } from "../../context/AppContext";
import { calculateDistanceKm } from "../../utils/mapIcons";
import { triggerNotificationsRefresh } from "../../utils/notifications";
import { reverseGeocode } from "../../utils/reverseGeocode";
import type { GeoLocation, Order } from "../../types";

type DeliveryTab = "nearby" | "active" | "completed";

export default function DeliveryDashboard() {
    const { axios } = useAppContext();

    const [nearbyOrders, setNearbyOrders] = useState<Order[]>([]);
    const [assignedOrders, setAssignedOrders] = useState<Order[]>([]);
    const [partnerLocation, setPartnerLocation] = useState<GeoLocation | null>(null);
    const [tab, setTab] = useState<DeliveryTab>("nearby");
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);

    // Live GPS tracking
    const [tracking, setTracking] = useState(false);
    const watchIdRef = useRef<number | null>(null);
    const gpsGeocodeAbortRef = useRef<AbortController | null>(null);
    const lastGpsGeocodeRef = useRef<{ lat: number; lng: number; timestamp: number } | null>(null);
    const [locationModalOpen, setLocationModalOpen] = useState(false);

    // Action states
    const [acceptingId, setAcceptingId] = useState<string | null>(null);
    const [otpModal, setOtpModal] = useState<string | null>(null);
    const [otp, setOtp] = useState("");
    const [submitting, setSubmitting] = useState(false);

    const [cancelModal, setCancelModal] = useState<string | null>(null);
    const [cancelReason, setCancelReason] = useState("");

    const fetchDeliveryOrders = useCallback(
        async (showRefreshSpinner = false, coords?: { lat: number; lng: number }) => {
            if (showRefreshSpinner) setRefreshing(true);
            try {
                const params =
                    coords && coords.lat && coords.lng
                        ? `?lat=${coords.lat}&lng=${coords.lng}`
                        : "";
                const { data } = await axios.get(`/api/delivery/orders${params}`);
                if (data.success) {
                    const nextNearby = (data.nearbyOrders || []).map(normalizeBackendOrder);
                    const nextAssigned = (data.assignedOrders || []).map(normalizeBackendOrder);
                    setNearbyOrders(nextNearby);
                    setAssignedOrders(nextAssigned);
                    if (data.partnerLocation) {
                        setPartnerLocation(data.partnerLocation);
                    }
                } else {
                    toast.error(data.message || "Failed to load deliveries");
                }
            } catch (error) {
                const message = error instanceof Error ? error.message : "Something went wrong";
                toast.error(message);
            } finally {
                setLoading(false);
                setRefreshing(false);
            }
        },
        [axios]
    );

    useEffect(() => {
        let active = true;
        const loadInitial = async () => {
            try {
                const { data } = await axios.get("/api/delivery/orders");
                if (!active) return;
                if (data.success) {
                    const nextNearby = (data.nearbyOrders || []).map(normalizeBackendOrder);
                    const nextAssigned = (data.assignedOrders || []).map(normalizeBackendOrder);
                    setNearbyOrders(nextNearby);
                    setAssignedOrders(nextAssigned);
                    if (data.partnerLocation) {
                        setPartnerLocation(data.partnerLocation);
                    }
                    const activeCount = nextAssigned.filter(
                        (o: Order) => o.status !== "Delivered" && o.status !== "Cancelled"
                    ).length;
                    if (nextNearby.length === 0 && activeCount > 0) {
                        setTab("active");
                    }
                } else {
                    toast.error(data.message || "Failed to load deliveries");
                }
            } catch (error) {
                if (!active) return;
                const message = error instanceof Error ? error.message : "Something went wrong";
                toast.error(message);
            } finally {
                if (active) setLoading(false);
            }
        };
        loadInitial();
        return () => {
            active = false;
        };
    }, [axios]);

    // Periodic refresh every 20s so newly dispatched nearby orders appear promptly
    useEffect(() => {
        const interval = window.setInterval(() => {
            fetchDeliveryOrders(true);
        }, 20000);
        return () => window.clearInterval(interval);
    }, [fetchDeliveryOrders]);

    const syncLocationToServer = useCallback(
        async (lat: number, lng: number, address?: string, showToast = false) => {
            try {
                const { data } = await axios.put("/api/delivery/location", {
                    lat,
                    lng,
                    address,
                });
                if (data.success && data.location) {
                    setPartnerLocation(data.location);
                    if (showToast) {
                        toast.success("Location updated! Refreshing nearby orders...");
                    }
                    await fetchDeliveryOrders(true, { lat, lng });
                } else if (showToast) {
                    toast.error(data.message || "Failed to update location");
                }
            } catch (error) {
                if (showToast) {
                    const message = error instanceof Error ? error.message : "Something went wrong";
                    toast.error(message);
                }
            }
        },
        [axios, fetchDeliveryOrders]
    );

    // Clean up geolocation watch on unmount
    useEffect(() => {
        return () => {
            if (watchIdRef.current !== null && navigator.geolocation) {
                navigator.geolocation.clearWatch(watchIdRef.current);
            }
            gpsGeocodeAbortRef.current?.abort();
        };
    }, []);

    const toggleLiveTracking = () => {
        if (tracking) {
            if (watchIdRef.current !== null && navigator.geolocation) {
                navigator.geolocation.clearWatch(watchIdRef.current);
                watchIdRef.current = null;
            }
            gpsGeocodeAbortRef.current?.abort();
            setTracking(false);
            toast.success("Stopped live GPS sharing");
            return;
        }

        if (!navigator.geolocation) {
            toast.error("Geolocation is not supported. Use 'Set Location' to pin on the map.");
            return;
        }

        setTracking(true);
        lastGpsGeocodeRef.current = null;
        let firstFix = true;
        watchIdRef.current = navigator.geolocation.watchPosition(
            (pos) => {
                const isFirstFix = firstFix;
                firstFix = false;
                const { latitude, longitude } = pos.coords;

                const last = lastGpsGeocodeRef.current;
                const now = Date.now();
                const shouldGeocode =
                    isFirstFix ||
                    !last ||
                    (now - last.timestamp >= 15000 &&
                        calculateDistanceKm(last.lat, last.lng, latitude, longitude) >= 0.15);

                void (async () => {
                    let resolvedAddress: string | undefined;
                    if (shouldGeocode) {
                        lastGpsGeocodeRef.current = {
                            lat: latitude,
                            lng: longitude,
                            timestamp: now,
                        };
                        gpsGeocodeAbortRef.current?.abort();
                        const controller = new AbortController();
                        gpsGeocodeAbortRef.current = controller;
                        try {
                            const resolved = await reverseGeocode(
                                latitude,
                                longitude,
                                controller.signal
                            );
                            if (resolved.formattedAddress) {
                                resolvedAddress = resolved.formattedAddress;
                            }
                        } catch {
                            // Keep existing address label if reverse geocoding fails or is aborted
                        }
                    }

                    await syncLocationToServer(latitude, longitude, resolvedAddress, isFirstFix);
                })();
            },
            () => {
                setTracking(false);
                if (watchIdRef.current !== null) {
                    navigator.geolocation.clearWatch(watchIdRef.current);
                    watchIdRef.current = null;
                }
                toast.error(
                    "Unable to access GPS. Click 'Set Location' to pick your position on the map."
                );
            },
            { enableHighAccuracy: true, maximumAge: 10000, timeout: 15000 }
        );
    };

    const handleAcceptOrder = async (orderId: string) => {
        setAcceptingId(orderId);
        try {
            const { data } = await axios.post(`/api/delivery/orders/${orderId}/accept`);
            if (data.success) {
                toast.success(data.message || "Order accepted!");
                triggerNotificationsRefresh();
                await fetchDeliveryOrders(true);
                setTab("active");
            } else {
                toast.error(data.message || "Unable to accept order");
                await fetchDeliveryOrders(true);
            }
        } catch (error) {
            const message = error instanceof Error ? error.message : "Something went wrong";
            toast.error(message);
        } finally {
            setAcceptingId(null);
        }
    };

    const handleComplete = async () => {
        if (!otpModal || otp.length !== 6) return;
        setSubmitting(true);
        try {
            const { data } = await axios.post(`/api/delivery/orders/${otpModal}/deliver`, {
                otp,
            });
            if (data.success) {
                toast.success(data.message || "Delivery marked as completed!");
                setOtpModal(null);
                setOtp("");
                triggerNotificationsRefresh();
                await fetchDeliveryOrders(true);
            } else {
                toast.error(data.message || "Failed to verify OTP");
            }
        } catch (error) {
            const message = error instanceof Error ? error.message : "Something went wrong";
            toast.error(message);
        } finally {
            setSubmitting(false);
        }
    };

    const handleCancel = async () => {
        if (!cancelModal) return;
        setSubmitting(true);
        try {
            const { data } = await axios.post(`/api/delivery/orders/${cancelModal}/cancel`, {
                reason: cancelReason,
            });
            if (data.success) {
                toast.success(data.message || "Delivery cancelled");
                setCancelModal(null);
                setCancelReason("");
                triggerNotificationsRefresh();
                await fetchDeliveryOrders(true);
            } else {
                toast.error(data.message || "Failed to cancel delivery");
            }
        } catch (error) {
            const message = error instanceof Error ? error.message : "Something went wrong";
            toast.error(message);
        } finally {
            setSubmitting(false);
        }
    };

    const activeOrders = assignedOrders.filter(
        (order) => order.status !== "Delivered" && order.status !== "Cancelled"
    );
    const completedOrders = assignedOrders.filter(
        (order) => order.status === "Delivered" || order.status === "Cancelled"
    );

    const displayedOrders =
        tab === "nearby" ? nearbyOrders : tab === "active" ? activeOrders : completedOrders;

    if (loading) return <Loading />;

    return (
        <div className="space-y-6">
            {/* Location Status Banner */}
            <div className="bg-white rounded-2xl border border-app-border p-4 sm:p-5 flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-3 min-w-0">
                    <div className="size-10 rounded-xl bg-app-cream flex-center shrink-0">
                        <MapPinIcon className="size-5 text-app-green" />
                    </div>
                    <div className="min-w-0">
                        <p className="text-sm font-bold text-zinc-900">Your Delivery Location</p>
                        <p className="text-xs text-zinc-500 truncate">
                            {partnerLocation
                                ? `${partnerLocation.address || "Kathmandu"} (${partnerLocation.lat.toFixed(4)}, ${partnerLocation.lng.toFixed(4)})`
                                : "Location not set yet"}
                        </p>
                    </div>
                </div>

                <div className="flex items-center gap-2 flex-wrap">
                    <button
                        type="button"
                        onClick={() => setLocationModalOpen(true)}
                        className="px-3.5 py-2 text-xs font-semibold rounded-xl border border-app-border bg-white text-zinc-700 hover:border-app-green hover:text-app-green transition-colors flex items-center gap-1.5 cursor-pointer"
                    >
                        <MapPinIcon className="size-3.5" />
                        Set Location on Map
                    </button>
                    <button
                        type="button"
                        onClick={toggleLiveTracking}
                        className={`px-3.5 py-2 text-xs font-semibold rounded-xl transition-colors flex items-center gap-1.5 cursor-pointer ${
                            tracking
                                ? "bg-green-600 text-white"
                                : "bg-app-green text-white hover:bg-app-green-light"
                        }`}
                    >
                        <NavigationIcon className={`size-3.5 ${tracking ? "animate-pulse" : ""}`} />
                        {tracking ? "Sharing Live GPS" : "Share Live GPS"}
                    </button>
                </div>
            </div>

            {/* Tabs + Refresh */}
            <div className="flex items-center gap-2 flex-wrap">
                <button
                    type="button"
                    onClick={() => setTab("nearby")}
                    className={`px-4 py-2 text-sm font-medium rounded-xl transition-colors flex items-center gap-2 cursor-pointer ${
                        tab === "nearby"
                            ? "bg-app-green text-white"
                            : "bg-white text-zinc-600 hover:bg-app-cream border border-app-border"
                    }`}
                >
                    <RadioIcon className={`size-3.5 ${nearbyOrders.length > 0 ? "animate-pulse" : ""}`} />
                    Nearby Orders
                    <span
                        className={`px-1.5 py-0.5 rounded-full text-[11px] font-bold ${
                            tab === "nearby"
                                ? "bg-white/20 text-white"
                                : "bg-amber-100 text-amber-800"
                        }`}
                    >
                        {nearbyOrders.length}
                    </span>
                </button>

                <button
                    type="button"
                    onClick={() => setTab("active")}
                    className={`px-4 py-2 text-sm font-medium rounded-xl transition-colors flex items-center gap-2 cursor-pointer ${
                        tab === "active"
                            ? "bg-app-green text-white"
                            : "bg-white text-zinc-600 hover:bg-app-cream border border-app-border"
                    }`}
                >
                    <TruckIcon className="size-3.5" />
                    Active Deliveries
                    <span
                        className={`px-1.5 py-0.5 rounded-full text-[11px] font-bold ${
                            tab === "active"
                                ? "bg-white/20 text-white"
                                : "bg-app-cream text-app-green"
                        }`}
                    >
                        {activeOrders.length}
                    </span>
                </button>

                <button
                    type="button"
                    onClick={() => setTab("completed")}
                    className={`px-4 py-2 text-sm font-medium rounded-xl transition-colors flex items-center gap-2 cursor-pointer ${
                        tab === "completed"
                            ? "bg-app-green text-white"
                            : "bg-white text-zinc-600 hover:bg-app-cream border border-app-border"
                    }`}
                >
                    Completed
                    <span
                        className={`px-1.5 py-0.5 rounded-full text-[11px] font-bold ${
                            tab === "completed"
                                ? "bg-white/20 text-white"
                                : "bg-zinc-100 text-zinc-600"
                        }`}
                    >
                        {completedOrders.length}
                    </span>
                </button>

                <button
                    type="button"
                    onClick={() => fetchDeliveryOrders(true)}
                    disabled={refreshing}
                    className="ml-auto px-3.5 py-2 text-xs font-semibold rounded-xl bg-white text-zinc-700 border border-app-border hover:border-app-green hover:text-app-green transition-colors flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
                >
                    <RefreshCwIcon className={`size-3.5 ${refreshing ? "animate-spin" : ""}`} />
                    {refreshing ? "Refreshing..." : "Refresh"}
                </button>
            </div>

            {/* Orders List */}
            {displayedOrders.length === 0 ? (
                <div className="text-center py-16 bg-white rounded-2xl border border-app-border px-4">
                    <PackageIcon className="size-12 text-app-border mx-auto mb-3" />
                    <p className="text-lg font-semibold text-zinc-900 mb-1">
                        {tab === "nearby"
                            ? "No nearby orders right now"
                            : tab === "active"
                              ? "No active deliveries"
                              : "No completed deliveries"}
                    </p>
                    <p className="text-sm text-zinc-500 max-w-md mx-auto">
                        {tab === "nearby"
                            ? "When a nearby seller switches an order to Out for Delivery automatically, it will appear here with pickup and customer locations on the map."
                            : tab === "active"
                              ? "Accept a nearby order or wait for a seller to assign a delivery to you."
                              : "Completed and cancelled deliveries will appear here."}
                    </p>
                </div>
            ) : (
                <div className="space-y-4">
                    {displayedOrders.map((order, idx) => (
                        <DeliveryOrderCard
                            key={`${tab}-${order._id}`}
                            order={order}
                            tab={tab}
                            partnerLocation={partnerLocation}
                            defaultMapOpen={idx === 0 && tab !== "completed"}
                            acceptingId={acceptingId}
                            onAcceptOrder={handleAcceptOrder}
                            setOtpModal={setOtpModal}
                            setCancelModal={setCancelModal}
                        />
                    ))}
                </div>
            )}

            {/* Set Location Modal */}
            {locationModalOpen && (
                <SetPartnerLocationModal
                    initialLat={partnerLocation?.lat ?? 27.7172}
                    initialLng={partnerLocation?.lng ?? 85.324}
                    initialAddress={partnerLocation?.address}
                    onClose={() => setLocationModalOpen(false)}
                    onSave={async (lat, lng, address) => {
                        await syncLocationToServer(lat, lng, address, true);
                        setLocationModalOpen(false);
                    }}
                />
            )}

            {/* OTP Modal */}
            {otpModal && (
                <OtpModal
                    setOtpModal={setOtpModal}
                    otp={otp}
                    setOtp={setOtp}
                    handleComplete={handleComplete}
                    submitting={submitting}
                />
            )}

            {/* Cancel Modal */}
            {cancelModal && (
                <CancelModal
                    setCancelModal={setCancelModal}
                    cancelReason={cancelReason}
                    setCancelReason={setCancelReason}
                    handleCancel={handleCancel}
                    submitting={submitting}
                />
            )}
        </div>
    );
}
