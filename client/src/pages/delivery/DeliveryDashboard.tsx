import { useCallback, useEffect, useRef, useState } from "react";
import {
    BellRingIcon,
    MapPinIcon,
    NavigationIcon,
    PackageIcon,
    PowerIcon,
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

type DeliveryTab = "requests" | "nearby" | "active" | "completed";

export default function DeliveryDashboard() {
    const { axios, deliveryPartner, setDeliveryPartner } = useAppContext();

    const [pendingAssignments, setPendingAssignments] = useState<Order[]>([]);
    const [nearbyOrders, setNearbyOrders] = useState<Order[]>([]);
    const [assignedOrders, setAssignedOrders] = useState<Order[]>([]);
    const [partnerLocation, setPartnerLocation] = useState<GeoLocation | null>(null);
    const [isAvailable, setIsAvailable] = useState<boolean>(
        deliveryPartner?.isAvailable !== false
    );
    const [togglingAvailability, setTogglingAvailability] = useState(false);
    const [tab, setTab] = useState<DeliveryTab>("requests");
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
    const [rejectModal, setRejectModal] = useState<string | null>(null);
    const [rejectReason, setRejectReason] = useState("");
    const [rejectingId, setRejectingId] = useState<string | null>(null);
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
                    const nextPending = (data.pendingAssignments || []).map(normalizeBackendOrder);
                    const nextNearby = (data.nearbyOrders || []).map(normalizeBackendOrder);
                    const nextAssigned = (data.assignedOrders || []).map(normalizeBackendOrder);
                    setPendingAssignments(nextPending);
                    setNearbyOrders(nextNearby);
                    setAssignedOrders(nextAssigned);
                    if (typeof data.isAvailable === "boolean") {
                        setIsAvailable(data.isAvailable);
                        setDeliveryPartner((prev) =>
                            prev ? { ...prev, isAvailable: data.isAvailable } : prev
                        );
                    }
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
        [axios, setDeliveryPartner]
    );

    useEffect(() => {
        let active = true;
        const loadInitial = async () => {
            try {
                const { data } = await axios.get("/api/delivery/orders");
                if (!active) return;
                if (data.success) {
                    const nextPending = (data.pendingAssignments || []).map(normalizeBackendOrder);
                    const nextNearby = (data.nearbyOrders || []).map(normalizeBackendOrder);
                    const nextAssigned = (data.assignedOrders || []).map(normalizeBackendOrder);
                    setPendingAssignments(nextPending);
                    setNearbyOrders(nextNearby);
                    setAssignedOrders(nextAssigned);
                    if (typeof data.isAvailable === "boolean") {
                        setIsAvailable(data.isAvailable);
                        setDeliveryPartner((prev) =>
                            prev ? { ...prev, isAvailable: data.isAvailable } : prev
                        );
                    }
                    if (data.partnerLocation) {
                        setPartnerLocation(data.partnerLocation);
                    }
                    const activeCount = nextAssigned.filter(
                        (o: Order) => o.status !== "Delivered" && o.status !== "Cancelled"
                    ).length;
                    if (nextPending.length > 0) {
                        setTab("requests");
                    } else if (nextNearby.length > 0) {
                        setTab("nearby");
                    } else if (activeCount > 0) {
                        setTab("active");
                    } else {
                        setTab("nearby");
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
    }, [axios, setDeliveryPartner]);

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

    const handleToggleAvailability = async () => {
        const nextStatus = !isAvailable;
        setTogglingAvailability(true);
        try {
            const { data } = await axios.put("/api/delivery/availability", {
                isAvailable: nextStatus,
            });
            if (data.success) {
                const confirmed = Boolean(data.isAvailable);
                setIsAvailable(confirmed);
                setDeliveryPartner((prev) =>
                    prev ? { ...prev, isAvailable: confirmed } : prev
                );
                toast.success(
                    data.message ||
                        (confirmed ? "You are now Active for deliveries" : "You are now Inactive")
                );
                await fetchDeliveryOrders(true);
            } else {
                toast.error(data.message || "Failed to update status");
            }
        } catch (error) {
            const message = error instanceof Error ? error.message : "Something went wrong";
            toast.error(message);
        } finally {
            setTogglingAvailability(false);
        }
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

    const handleRejectConfirm = async () => {
        if (!rejectModal) return;
        setRejectingId(rejectModal);
        setSubmitting(true);
        try {
            const { data } = await axios.post(`/api/delivery/orders/${rejectModal}/reject`, {
                reason: rejectReason,
            });
            if (data.success) {
                toast.success(data.message || "Delivery assignment rejected");
                setRejectModal(null);
                setRejectReason("");
                triggerNotificationsRefresh();
                await fetchDeliveryOrders(true);
            } else {
                toast.error(data.message || "Failed to reject assignment");
                await fetchDeliveryOrders(true);
            }
        } catch (error) {
            const message = error instanceof Error ? error.message : "Something went wrong";
            toast.error(message);
        } finally {
            setRejectingId(null);
            setSubmitting(false);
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
        tab === "requests"
            ? pendingAssignments
            : tab === "nearby"
              ? nearbyOrders
              : tab === "active"
                ? activeOrders
                : completedOrders;

    if (loading) return <Loading />;

    return (
        <div className="space-y-6">
            {/* Availability Status Banner */}
            <div
                className={`rounded-2xl border p-4 sm:p-5 flex flex-wrap items-center justify-between gap-4 transition-colors ${
                    isAvailable
                        ? "bg-green-50/70 border-green-200"
                        : "bg-zinc-50 border-zinc-200"
                }`}
            >
                <div className="flex items-center gap-3 min-w-0">
                    <div
                        className={`size-10 rounded-xl flex-center shrink-0 ${
                            isAvailable
                                ? "bg-green-600 text-white"
                                : "bg-zinc-300 text-zinc-700"
                        }`}
                    >
                        <PowerIcon className="size-5" />
                    </div>
                    <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                            <p className="text-sm font-bold text-zinc-900">
                                Rider Availability Status
                            </p>
                            <span
                                className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                                    isAvailable
                                        ? "bg-green-100 text-green-800"
                                        : "bg-zinc-200 text-zinc-700"
                                }`}
                            >
                                <span
                                    className={`size-2 rounded-full ${
                                        isAvailable ? "bg-green-500 animate-pulse" : "bg-zinc-500"
                                    }`}
                                />
                                {isAvailable ? "Active" : "Inactive"}
                            </span>
                        </div>
                        <p className="text-xs text-zinc-600 mt-0.5">
                            {isAvailable
                                ? "You are Active — sellers can see your name and assign deliveries to you."
                                : "You are Inactive — hidden from sellers until you switch back to Active."}
                        </p>
                    </div>
                </div>

                <button
                    type="button"
                    disabled={togglingAvailability}
                    onClick={handleToggleAvailability}
                    className={`px-4 py-2 text-xs sm:text-sm font-semibold rounded-xl transition-colors flex items-center gap-2 cursor-pointer disabled:opacity-60 ${
                        isAvailable
                            ? "bg-white border border-red-200 text-red-700 hover:bg-red-50"
                            : "bg-app-green text-white hover:bg-app-green-light"
                    }`}
                >
                    <PowerIcon className="size-4" />
                    {togglingAvailability
                        ? "Updating..."
                        : isAvailable
                          ? "Switch to Inactive"
                          : "Switch to Active"}
                </button>
            </div>

            {/* Pending Assignment Alert when on another tab */}
            {pendingAssignments.length > 0 && tab !== "requests" && (
                <div className="bg-orange-50 border border-orange-200 rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                        <div className="size-9 rounded-xl bg-orange-100 text-orange-700 flex-center shrink-0">
                            <BellRingIcon className="size-4.5 animate-pulse" />
                        </div>
                        <div>
                            <p className="text-sm font-bold text-orange-900">
                                {pendingAssignments.length} Seller Delivery Assignment
                                {pendingAssignments.length > 1 ? "s" : ""} Waiting
                            </p>
                            <p className="text-xs text-orange-800/80">
                                Review and accept or reject your assigned delivery request
                                {pendingAssignments.length > 1 ? "s" : ""}.
                            </p>
                        </div>
                    </div>
                    <button
                        type="button"
                        onClick={() => setTab("requests")}
                        className="px-4 py-2 rounded-xl bg-orange-600 hover:bg-orange-700 text-white text-xs font-semibold cursor-pointer transition-colors"
                    >
                        View Request{pendingAssignments.length > 1 ? "s" : ""}
                    </button>
                </div>
            )}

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
                    onClick={() => setTab("requests")}
                    className={`px-4 py-2 text-sm font-medium rounded-xl transition-colors flex items-center gap-2 cursor-pointer ${
                        tab === "requests"
                            ? "bg-app-green text-white"
                            : "bg-white text-zinc-600 hover:bg-app-cream border border-app-border"
                    }`}
                >
                    <BellRingIcon
                        className={`size-3.5 ${pendingAssignments.length > 0 ? "animate-pulse" : ""}`}
                    />
                    Assigned Requests
                    <span
                        className={`px-1.5 py-0.5 rounded-full text-[11px] font-bold ${
                            tab === "requests"
                                ? "bg-white/20 text-white"
                                : pendingAssignments.length > 0
                                  ? "bg-orange-100 text-orange-800"
                                  : "bg-zinc-100 text-zinc-600"
                        }`}
                    >
                        {pendingAssignments.length}
                    </span>
                </button>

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
                        {tab === "requests"
                            ? "No pending delivery assignments"
                            : tab === "nearby"
                              ? isAvailable
                                  ? "No nearby orders right now"
                                  : "You are currently Inactive"
                              : tab === "active"
                                ? "No active deliveries"
                                : "No completed deliveries"}
                    </p>
                    <p className="text-sm text-zinc-500 max-w-md mx-auto">
                        {tab === "requests"
                            ? "When a seller assigns a specific order to you, it will appear here so you can accept or reject it."
                            : tab === "nearby"
                              ? isAvailable
                                  ? "When a nearby seller switches an order to Out for Delivery automatically, it will appear here with pickup and customer locations on the map."
                                  : "Switch your status to Active above to appear in seller lists and receive nearby delivery requests."
                              : tab === "active"
                                ? "Accept an assigned request or a nearby order to start delivering."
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
                            rejectingId={rejectingId}
                            onAcceptOrder={handleAcceptOrder}
                            onRejectOrder={(id) => {
                                setRejectModal(id);
                                setRejectReason("");
                            }}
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

            {/* Reject Assignment Modal */}
            {rejectModal && (
                <>
                    <div
                        className="fixed inset-0 bg-black/40 z-50"
                        onClick={() => !submitting && setRejectModal(null)}
                    />
                    <div className="fixed inset-0 z-50 flex-center p-4">
                        <div className="bg-white rounded-2xl p-6 w-full max-w-md border border-app-border shadow-xl animate-fade-in">
                            <h3 className="text-lg font-semibold text-red-600 mb-1">
                                Reject Delivery Assignment
                            </h3>
                            <p className="text-sm text-zinc-500 mb-4">
                                The seller will be notified to assign another active delivery partner. Optionally share a brief reason:
                            </p>
                            <textarea
                                value={rejectReason}
                                onChange={(e) => setRejectReason(e.target.value)}
                                rows={3}
                                placeholder="Reason (optional, e.g. Currently far away, vehicle issue)..."
                                className="w-full px-4 py-3 text-sm rounded-xl border border-app-border focus:border-red-400 outline-none resize-none mb-4"
                            />
                            <div className="flex items-center gap-2.5">
                                <button
                                    type="button"
                                    disabled={submitting}
                                    onClick={() => {
                                        setRejectModal(null);
                                        setRejectReason("");
                                    }}
                                    className="flex-1 py-2.5 text-sm font-medium text-zinc-600 bg-zinc-100 rounded-xl hover:bg-zinc-200 transition-colors cursor-pointer disabled:opacity-50"
                                >
                                    Back
                                </button>
                                <button
                                    type="button"
                                    disabled={submitting}
                                    onClick={handleRejectConfirm}
                                    className="flex-1 py-2.5 text-sm font-medium text-white bg-red-600 rounded-xl hover:bg-red-700 transition-colors cursor-pointer disabled:opacity-50"
                                >
                                    {submitting ? "Rejecting..." : "Confirm Reject"}
                                </button>
                            </div>
                        </div>
                    </div>
                </>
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
