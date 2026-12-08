import { Request, Response } from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import DeliveryPartner, { type IDeliveryPartner } from "../models/DeliveryPartner.js";
import Order from "../models/Order.js";
import { createNotification } from "./notificationController.js";
import { authCookieOptions as cookieOptions, clearOtherAuthCookies } from "../configs/authCookies.js";
import {
    calculateDistanceKm,
    DEFAULT_PARTNER_LOCATION,
    DEFAULT_STORE_LOCATION,
    isValidCoord,
} from "../utils/geo.js";

const cleanEnv = (value?: string): string =>
    (value || "").trim().replace(/^["']|["']$/g, "");

const buildEnvDeliveryProfile = (email: string) => ({
    _id: "primary-delivery",
    name: "Primary Delivery Partner",
    email: email.toLowerCase(),
    phone: "",
    vehicleType: "bike" as const,
    location: { ...DEFAULT_PARTNER_LOCATION, updatedAt: null },
    isActive: true,
    isAvailable: true,
    createdAt: null,
});

const resolveOrEnsurePartnerDoc = async (req: Request): Promise<IDeliveryPartner | null> => {
    const { deliveryId, deliveryEmail, isEnvDelivery } = req.body || {};

    if (deliveryId) {
        return DeliveryPartner.findById(deliveryId);
    }

    if (isEnvDelivery && deliveryEmail) {
        const normalized = String(deliveryEmail).toLowerCase();
        const existing = await DeliveryPartner.findOne({ email: normalized });
        if (existing) return existing;

        const envPassword = cleanEnv(process.env.DELIVERY_PASSWORD) || "delivery123";
        const hashedPassword = await bcrypt.hash(envPassword, 10);
        return DeliveryPartner.create({
            name: "Primary Delivery Partner",
            email: normalized,
            phone: "",
            vehicleType: "bike",
            location: { ...DEFAULT_PARTNER_LOCATION, updatedAt: null },
            password: hashedPassword,
            isActive: true,
        });
    }

    return null;
};

// Login Delivery Partner : /api/delivery/login
export const deliveryLogin = async (req: Request, res: Response): Promise<void> => {
    try {
        const { email, password } = req.body;
        const normalizedEmail = typeof email === "string" ? email.trim().toLowerCase() : "";
        const deliveryEmail = cleanEnv(process.env.DELIVERY_EMAIL);
        const deliveryPassword = cleanEnv(process.env.DELIVERY_PASSWORD);

        // First check DeliveryPartner accounts in MongoDB
        if (normalizedEmail && typeof password === "string") {
            const partner = await DeliveryPartner.findOne({ email: normalizedEmail });
            if (partner) {
                if (!partner.isActive) {
                    res.json({
                        success: false,
                        message: "Delivery account is deactivated. Contact admin.",
                    });
                    return;
                }
                const isMatch = await bcrypt.compare(password, partner.password);
                if (isMatch) {
                    const token = jwt.sign(
                        {
                            deliveryId: partner._id.toString(),
                            email: partner.email,
                            role: "delivery",
                        },
                        process.env.JWT_SECRET as string,
                        { expiresIn: "7d" }
                    );

                    clearOtherAuthCookies(res, "deliveryToken");
                    res.cookie("deliveryToken", token, {
                        ...cookieOptions,
                        maxAge: 7 * 24 * 60 * 60 * 1000,
                    });

                    res.json({
                        success: true,
                        message: "Logged In",
                        partner: {
                            _id: partner._id,
                            name: partner.name,
                            email: partner.email,
                            phone: partner.phone,
                            vehicleType: partner.vehicleType,
                            location: partner.location || { ...DEFAULT_PARTNER_LOCATION, updatedAt: null },
                            isActive: partner.isActive,
                            isAvailable: partner.isAvailable !== false,
                            createdAt: partner.createdAt,
                        },
                    });
                    return;
                }
                res.json({ success: false, message: "Invalid Credentials" });
                return;
            }
        }

        // Fallback to primary env-configured delivery credentials
        if (
            deliveryEmail &&
            deliveryPassword &&
            normalizedEmail &&
            password === deliveryPassword &&
            normalizedEmail === deliveryEmail.toLowerCase()
        ) {
            const token = jwt.sign(
                { email: deliveryEmail.toLowerCase(), role: "delivery" },
                process.env.JWT_SECRET as string,
                { expiresIn: "7d" }
            );

            clearOtherAuthCookies(res, "deliveryToken");
            res.cookie("deliveryToken", token, {
                ...cookieOptions,
                maxAge: 7 * 24 * 60 * 60 * 1000,
            });

            res.json({
                success: true,
                message: "Logged In",
                partner: buildEnvDeliveryProfile(deliveryEmail),
            });
            return;
        }

        res.json({ success: false, message: "Invalid Credentials" });
    } catch (error) {
        const message = error instanceof Error ? error.message : "Something went wrong";
        console.log(message);
        res.json({ success: false, message });
    }
};

// Delivery Partner isAuth : /api/delivery/is-auth
export const isDeliveryAuth = async (req: Request, res: Response): Promise<void> => {
    try {
        const { deliveryId, deliveryEmail, isEnvDelivery } = req.body;

        if (deliveryId) {
            const partner = await DeliveryPartner.findById(deliveryId).select("-password").lean();
            if (!partner) {
                res.json({ success: false, message: "Delivery partner not found" });
                return;
            }
            res.json({
                success: true,
                partner: {
                    ...partner,
                    isAvailable: partner.isAvailable !== false,
                },
            });
            return;
        }

        if (isEnvDelivery && deliveryEmail) {
            const existing = await DeliveryPartner.findOne({
                email: String(deliveryEmail).toLowerCase(),
            })
                .select("-password")
                .lean();
            if (existing) {
                res.json({
                    success: true,
                    partner: {
                        ...existing,
                        isAvailable: existing.isAvailable !== false,
                    },
                });
                return;
            }
            res.json({ success: true, partner: buildEnvDeliveryProfile(deliveryEmail) });
            return;
        }

        res.json({ success: false, message: "Not Authorized" });
    } catch (error) {
        const message = error instanceof Error ? error.message : "Something went wrong";
        console.log(message);
        res.json({ success: false, message });
    }
};

// Update Delivery Partner Profile : /api/delivery/profile
export const updateDeliveryProfile = async (req: Request, res: Response): Promise<void> => {
    try {
        const { deliveryId, deliveryEmail, isEnvDelivery, name, email, phone, vehicleType } =
            req.body;

        const trimmedName = typeof name === "string" ? name.trim() : "";
        const trimmedEmail = typeof email === "string" ? email.trim().toLowerCase() : "";
        const trimmedPhone = typeof phone === "string" ? phone.trim() : "";
        const validVehicle =
            vehicleType === "bike" || vehicleType === "scooter" || vehicleType === "car"
                ? vehicleType
                : "bike";

        if (!trimmedName || !trimmedEmail) {
            res.json({ success: false, message: "Name and email are required" });
            return;
        }

        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailRegex.test(trimmedEmail)) {
            res.json({ success: false, message: "Please enter a valid email address" });
            return;
        }

        const existingWithEmail = await DeliveryPartner.findOne({
            email: trimmedEmail,
            ...(deliveryId ? { _id: { $ne: deliveryId } } : {}),
        });

        if (existingWithEmail) {
            res.json({
                success: false,
                message: "Email is already in use by another delivery partner account",
            });
            return;
        }

        let updatedPartner;

        if (deliveryId) {
            updatedPartner = await DeliveryPartner.findByIdAndUpdate(
                deliveryId,
                {
                    name: trimmedName,
                    email: trimmedEmail,
                    phone: trimmedPhone,
                    vehicleType: validVehicle,
                },
                { new: true }
            ).select("-password");

            if (!updatedPartner) {
                res.json({ success: false, message: "Delivery partner not found" });
                return;
            }
        } else if (isEnvDelivery) {
            const envPassword = cleanEnv(process.env.DELIVERY_PASSWORD) || "delivery123";
            const hashedPassword = await bcrypt.hash(envPassword, 10);
            const created = await DeliveryPartner.create({
                name: trimmedName,
                email: trimmedEmail,
                phone: trimmedPhone,
                vehicleType: validVehicle,
                password: hashedPassword,
                isActive: true,
            });
            updatedPartner = await DeliveryPartner.findById(created._id).select("-password");
        } else {
            res.json({ success: false, message: "Not Authorized" });
            return;
        }

        if (!updatedPartner) {
            res.json({ success: false, message: "Failed to update delivery partner profile" });
            return;
        }

        // Refresh cookie if email changed or env account was persisted to DB
        if (isEnvDelivery || trimmedEmail !== deliveryEmail) {
            const token = jwt.sign(
                {
                    deliveryId: updatedPartner._id.toString(),
                    email: updatedPartner.email,
                    role: "delivery",
                },
                process.env.JWT_SECRET as string,
                { expiresIn: "7d" }
            );
            clearOtherAuthCookies(res, "deliveryToken");
            res.cookie("deliveryToken", token, {
                ...cookieOptions,
                maxAge: 7 * 24 * 60 * 60 * 1000,
            });
        }

        await createNotification({
            recipientRole: "delivery",
            recipientId: updatedPartner._id.toString(),
            title: "Account Updated",
            message: "Your delivery partner profile information was updated successfully.",
            type: "account",
            link: "/delivery/account",
        });

        res.json({
            success: true,
            message: "Account information updated successfully",
            partner: updatedPartner,
        });
    } catch (error) {
        const message = error instanceof Error ? error.message : "Something went wrong";
        console.log(message);
        res.json({ success: false, message });
    }
};

// Change Delivery Partner Password : /api/delivery/password
export const changeDeliveryPassword = async (req: Request, res: Response): Promise<void> => {
    try {
        const { deliveryId, deliveryEmail, isEnvDelivery, currentPassword, newPassword } = req.body;

        if (!currentPassword || !newPassword) {
            res.json({
                success: false,
                message: "Current password and new password are required",
            });
            return;
        }

        if (String(newPassword).length < 6) {
            res.json({
                success: false,
                message: "New password must be at least 6 characters long",
            });
            return;
        }

        let targetDeliveryId = deliveryId ? String(deliveryId) : "";

        if (deliveryId) {
            const partner = await DeliveryPartner.findById(deliveryId);
            if (!partner) {
                res.json({ success: false, message: "Delivery partner not found" });
                return;
            }
            const isMatch = await bcrypt.compare(String(currentPassword), partner.password);
            if (!isMatch) {
                res.json({ success: false, message: "Current password is incorrect" });
                return;
            }
            partner.password = await bcrypt.hash(String(newPassword), 10);
            await partner.save();
        } else if (isEnvDelivery && deliveryEmail) {
            const envPassword = cleanEnv(process.env.DELIVERY_PASSWORD);
            if (String(currentPassword) !== envPassword) {
                res.json({ success: false, message: "Current password is incorrect" });
                return;
            }
            const hashedPassword = await bcrypt.hash(String(newPassword), 10);
            const created = await DeliveryPartner.create({
                name: "Primary Delivery Partner",
                email: String(deliveryEmail).toLowerCase(),
                phone: "",
                vehicleType: "bike",
                password: hashedPassword,
                isActive: true,
            });
            targetDeliveryId = created._id.toString();

            const token = jwt.sign(
                { deliveryId: targetDeliveryId, email: created.email, role: "delivery" },
                process.env.JWT_SECRET as string,
                { expiresIn: "7d" }
            );
            clearOtherAuthCookies(res, "deliveryToken");
            res.cookie("deliveryToken", token, {
                ...cookieOptions,
                maxAge: 7 * 24 * 60 * 60 * 1000,
            });
        } else {
            res.json({ success: false, message: "Not Authorized" });
            return;
        }

        if (targetDeliveryId) {
            await createNotification({
                recipientRole: "delivery",
                recipientId: targetDeliveryId,
                title: "Password Changed",
                message: "Your delivery partner password was updated successfully.",
                type: "account",
                link: "/delivery/account",
            });
        }

        res.json({ success: true, message: "Password updated successfully" });
    } catch (error) {
        const message = error instanceof Error ? error.message : "Something went wrong";
        console.log(message);
        res.json({ success: false, message });
    }
};

// Logout Delivery Partner : /api/delivery/logout
export const deliveryLogout = async (_req: Request, res: Response): Promise<void> => {
    try {
        res.clearCookie("deliveryToken", cookieOptions);

        res.json({ success: true, message: "Logged Out" });
    } catch (error) {
        const message = error instanceof Error ? error.message : "Something went wrong";
        console.log(message);
        res.json({ success: false, message });
    }
};

// Update Delivery Partner Availability Status (Active / Inactive) : PUT /api/delivery/availability
export const updateDeliveryAvailability = async (req: Request, res: Response): Promise<void> => {
    try {
        const partner = await resolveOrEnsurePartnerDoc(req);
        if (!partner) {
            res.json({ success: false, message: "Not Authorized" });
            return;
        }

        const nextAvailable =
            typeof req.body?.isAvailable === "boolean"
                ? req.body.isAvailable
                : !(partner.isAvailable !== false);

        partner.isAvailable = nextAvailable;
        await partner.save();

        res.json({
            success: true,
            message: nextAvailable
                ? "Status set to Active — sellers can now assign deliveries to you"
                : "Status set to Inactive — you are hidden from seller assignment lists",
            isAvailable: partner.isAvailable,
            partner: {
                _id: partner._id,
                name: partner.name,
                email: partner.email,
                phone: partner.phone,
                vehicleType: partner.vehicleType,
                location: partner.location,
                isActive: partner.isActive,
                isAvailable: partner.isAvailable,
                createdAt: partner.createdAt,
            },
        });
    } catch (error) {
        const message = error instanceof Error ? error.message : "Something went wrong";
        console.log(message);
        res.json({ success: false, message });
    }
};

// Update Delivery Partner Live Location : PUT /api/delivery/location
export const updateDeliveryLocation = async (req: Request, res: Response): Promise<void> => {
    try {
        const { lat, lng, address } = req.body;

        if (!isValidCoord(lat, lng)) {
            res.json({ success: false, message: "Valid latitude and longitude are required" });
            return;
        }

        const partner = await resolveOrEnsurePartnerDoc(req);
        if (!partner) {
            res.json({ success: false, message: "Not Authorized" });
            return;
        }

        const roundedLat = Number(Number(lat).toFixed(5));
        const roundedLng = Number(Number(lng).toFixed(5));
        const now = new Date();

        partner.location = {
            address:
                typeof address === "string" && address.trim()
                    ? address.trim()
                    : partner.location?.address || DEFAULT_PARTNER_LOCATION.address,
            lat: roundedLat,
            lng: roundedLng,
            updatedAt: now,
        };
        await partner.save();

        // Sync liveLocation to this partner's accepted active Out for Delivery orders
        await Order.updateMany(
            {
                deliveryPartner: partner._id,
                status: "Out for Delivery",
                assignmentStatus: { $ne: "pending" },
            },
            {
                $set: {
                    liveLocation: {
                        lat: roundedLat,
                        lng: roundedLng,
                        updatedAt: now.toISOString(),
                    },
                },
            }
        );

        res.json({
            success: true,
            message: "Location updated",
            location: partner.location,
        });
    } catch (error) {
        const message = error instanceof Error ? error.message : "Something went wrong";
        console.log(message);
        res.json({ success: false, message });
    }
};

// Get Delivery Partner Orders (Nearby Available + Assigned) : GET /api/delivery/orders
export const getDeliveryOrders = async (req: Request, res: Response): Promise<void> => {
    try {
        const partner = await resolveOrEnsurePartnerDoc(req);
        if (!partner) {
            res.json({ success: false, message: "Not Authorized" });
            return;
        }

        // Allow optional query coordinates for immediate nearby check
        const qLat = req.query.lat;
        const qLng = req.query.lng;
        const hasQueryCoords = isValidCoord(qLat, qLng);
        const hasPartnerCoords = isValidCoord(partner.location?.lat, partner.location?.lng);

        const partnerLat = hasQueryCoords
            ? Number(qLat)
            : hasPartnerCoords
              ? partner.location.lat
              : DEFAULT_PARTNER_LOCATION.lat;
        const partnerLng = hasQueryCoords
            ? Number(qLng)
            : hasPartnerCoords
              ? partner.location.lng
              : DEFAULT_PARTNER_LOCATION.lng;

        const isPartnerAvailable = partner.isAvailable !== false;

        const [pendingDocs, assignedDocs, openAutoDocs] = await Promise.all([
            Order.find({
                deliveryPartner: partner._id,
                status: "Out for Delivery",
                assignmentStatus: "pending",
                $or: [{ paymentType: "COD" }, { isPaid: true }],
            })
                .select("-deliveryOtp")
                .populate("items.product address")
                .populate("userId", "name email phone")
                .populate("deliveryPartner", "name email phone vehicleType location isActive isAvailable")
                .sort({ updatedAt: -1 })
                .lean(),
            Order.find({
                deliveryPartner: partner._id,
                assignmentStatus: { $ne: "pending" },
                $or: [{ paymentType: "COD" }, { isPaid: true }],
            })
                .select("-deliveryOtp")
                .populate("items.product address")
                .populate("userId", "name email phone")
                .populate("deliveryPartner", "name email phone vehicleType location isActive isAvailable")
                .sort({ updatedAt: -1 })
                .lean(),
            isPartnerAvailable
                ? Order.find({
                      status: "Out for Delivery",
                      deliveryMode: "auto",
                      deliveryPartner: null,
                      $or: [{ paymentType: "COD" }, { isPaid: true }],
                  })
                      .select("-deliveryOtp")
                      .populate("items.product address")
                      .populate("userId", "name email phone")
                      .sort({ createdAt: -1 })
                      .lean()
                : Promise.resolve([]),
        ]);

        const enrichOrderWithDistances = (ord: Record<string, unknown>) => {
            const pickup = ord.pickupLocation as
                | { lat?: number; lng?: number; shopName?: string; address?: string; phone?: string; sellerName?: string }
                | undefined;
            const addr = ord.address as { lat?: number; lng?: number } | undefined;

            const pickupLat = isValidCoord(pickup?.lat, pickup?.lng)
                ? Number(pickup!.lat)
                : DEFAULT_STORE_LOCATION.lat;
            const pickupLng = isValidCoord(pickup?.lat, pickup?.lng)
                ? Number(pickup!.lng)
                : DEFAULT_STORE_LOCATION.lng;
            const custLat = isValidCoord(addr?.lat, addr?.lng)
                ? Number(addr!.lat)
                : DEFAULT_PARTNER_LOCATION.lat;
            const custLng = isValidCoord(addr?.lat, addr?.lng)
                ? Number(addr!.lng)
                : DEFAULT_PARTNER_LOCATION.lng;

            const distanceToPickupKm = calculateDistanceKm(
                partnerLat,
                partnerLng,
                pickupLat,
                pickupLng
            );
            const pickupToCustomerKm = calculateDistanceKm(
                pickupLat,
                pickupLng,
                custLat,
                custLng
            );

            return {
                ...ord,
                pickupLocation: {
                    sellerName: pickup?.sellerName || "Seller",
                    shopName: pickup?.shopName || "KisanKo Store",
                    address: pickup?.address || DEFAULT_STORE_LOCATION.address,
                    phone: pickup?.phone || "",
                    lat: pickupLat,
                    lng: pickupLng,
                },
                distanceToPickupKm,
                pickupToCustomerKm,
            };
        };

        const nearbyOrders = openAutoDocs
            .map((doc) => enrichOrderWithDistances(doc as unknown as Record<string, unknown>))
            .filter((ord) => {
                const radius = Number((ord as { nearbyRadiusKm?: number }).nearbyRadiusKm || 15);
                return ord.distanceToPickupKm <= radius;
            })
            .sort((a, b) => a.distanceToPickupKm - b.distanceToPickupKm);

        const pendingAssignments = pendingDocs.map((doc) =>
            enrichOrderWithDistances(doc as unknown as Record<string, unknown>)
        );

        const assignedOrders = assignedDocs.map((doc) =>
            enrichOrderWithDistances(doc as unknown as Record<string, unknown>)
        );

        res.json({
            success: true,
            isAvailable: isPartnerAvailable,
            partnerLocation: {
                address: partner.location?.address || DEFAULT_PARTNER_LOCATION.address,
                lat: partnerLat,
                lng: partnerLng,
                updatedAt: partner.location?.updatedAt || null,
            },
            pendingAssignments,
            nearbyOrders,
            assignedOrders,
        });
    } catch (error) {
        const message = error instanceof Error ? error.message : "Something went wrong";
        console.log(message);
        res.json({ success: false, message });
    }
};

// Accept a Pending Manual Assignment OR Nearby Auto-Dispatched Order : POST /api/delivery/orders/:orderId/accept
export const acceptNearbyOrder = async (req: Request, res: Response): Promise<void> => {
    try {
        const { orderId } = req.params;
        const partner = await resolveOrEnsurePartnerDoc(req);

        if (!partner) {
            res.json({ success: false, message: "Not Authorized" });
            return;
        }

        const partnerLat = isValidCoord(partner.location?.lat, partner.location?.lng)
            ? partner.location.lat
            : DEFAULT_PARTNER_LOCATION.lat;
        const partnerLng = isValidCoord(partner.location?.lat, partner.location?.lng)
            ? partner.location.lng
            : DEFAULT_PARTNER_LOCATION.lng;
        const now = new Date();

        // 1. Check if this is a pending manual assignment specifically for this partner
        let updatedOrder = await Order.findOneAndUpdate(
            {
                _id: orderId,
                status: "Out for Delivery",
                deliveryPartner: partner._id,
                assignmentStatus: "pending",
            },
            {
                $set: {
                    assignmentStatus: "accepted",
                    acceptedAt: now,
                    liveLocation: {
                        lat: partnerLat,
                        lng: partnerLng,
                        updatedAt: now.toISOString(),
                    },
                },
                $push: {
                    statusHistory: {
                        status: "Out for Delivery",
                        timestamp: now.toISOString(),
                        note: `Delivery assignment accepted by ${partner.name}`,
                    },
                },
            },
            { new: true }
        )
            .select("-deliveryOtp")
            .populate("items.product address")
            .populate("userId", "name email phone")
            .populate("deliveryPartner", "name email phone vehicleType location isActive isAvailable");

        let wasManualAssignment = Boolean(updatedOrder);

        // 2. Otherwise check if this is an open auto-dispatched nearby order
        if (!updatedOrder) {
            if (partner.isAvailable === false) {
                res.json({
                    success: false,
                    message: "Switch your status to Active before accepting nearby orders.",
                });
                return;
            }

            updatedOrder = await Order.findOneAndUpdate(
                {
                    _id: orderId,
                    status: "Out for Delivery",
                    deliveryMode: "auto",
                    deliveryPartner: null,
                },
                {
                    $set: {
                        deliveryPartner: partner._id,
                        assignmentStatus: "accepted",
                        acceptedAt: now,
                        liveLocation: {
                            lat: partnerLat,
                            lng: partnerLng,
                            updatedAt: now.toISOString(),
                        },
                    },
                    $push: {
                        statusHistory: {
                            status: "Out for Delivery",
                            timestamp: now.toISOString(),
                            note: `Accepted by nearby delivery partner ${partner.name}`,
                        },
                    },
                },
                { new: true }
            )
                .select("-deliveryOtp")
                .populate("items.product address")
                .populate("userId", "name email phone")
                .populate("deliveryPartner", "name email phone vehicleType location isActive isAvailable");
            wasManualAssignment = false;
        }

        if (!updatedOrder) {
            res.json({
                success: false,
                message: "This order is no longer available or has already been accepted.",
            });
            return;
        }

        const shortId = updatedOrder._id.toString().slice(-6).toUpperCase();
        const customerId =
            typeof updatedOrder.userId === "object" && updatedOrder.userId !== null
                ? String((updatedOrder.userId as { _id?: unknown })._id)
                : String(updatedOrder.userId);

        await Promise.all([
            createNotification({
                recipientRole: "customer",
                recipientId: customerId,
                title: "Delivery Partner Assigned",
                message: `${partner.name} has accepted your order #${shortId} and is on the way!`,
                type: "delivery",
                link: `/orders/${updatedOrder._id}`,
            }),
            createNotification({
                recipientRole: "seller",
                recipientId: updatedOrder.sellerId || "broadcast",
                title: wasManualAssignment
                    ? "Delivery Assignment Accepted"
                    : "Order Accepted by Delivery Partner",
                message: `${partner.name} accepted order #${shortId} for pickup and delivery.`,
                type: "delivery",
                link: "/seller/orders",
            }),
        ]);

        res.json({
            success: true,
            message: "Order accepted! Head to the seller location for pickup.",
            order: updatedOrder,
        });
    } catch (error) {
        const message = error instanceof Error ? error.message : "Something went wrong";
        console.log(message);
        res.json({ success: false, message });
    }
};

// Reject a Pending Manual Delivery Assignment : POST /api/delivery/orders/:orderId/reject
export const rejectAssignedOrder = async (req: Request, res: Response): Promise<void> => {
    try {
        const { orderId } = req.params;
        const { reason } = req.body || {};
        const partner = await resolveOrEnsurePartnerDoc(req);

        if (!partner) {
            res.json({ success: false, message: "Not Authorized" });
            return;
        }

        const trimmedReason = typeof reason === "string" ? reason.trim() : "";
        const now = new Date();

        const updatedOrder = await Order.findOneAndUpdate(
            {
                _id: orderId,
                status: "Out for Delivery",
                deliveryPartner: partner._id,
                assignmentStatus: "pending",
            },
            {
                $set: {
                    deliveryPartner: null,
                    assignmentStatus: "rejected",
                    acceptedAt: null,
                    liveLocation: { lat: 0, lng: 0, updatedAt: "" },
                },
                $push: {
                    statusHistory: {
                        status: "Out for Delivery",
                        timestamp: now.toISOString(),
                        note: trimmedReason
                            ? `Delivery assignment rejected by ${partner.name}: ${trimmedReason}`
                            : `Delivery assignment rejected by ${partner.name}`,
                    },
                },
            },
            { new: true }
        );

        if (!updatedOrder) {
            res.json({
                success: false,
                message: "Pending assignment not found or already handled.",
            });
            return;
        }

        const shortId = updatedOrder._id.toString().slice(-6).toUpperCase();
        await createNotification({
            recipientRole: "seller",
            recipientId: updatedOrder.sellerId || "broadcast",
            title: "Delivery Assignment Rejected",
            message: trimmedReason
                ? `${partner.name} rejected order #${shortId} (${trimmedReason}). Please assign another active delivery partner.`
                : `${partner.name} rejected order #${shortId}. Please assign another active delivery partner.`,
            type: "delivery",
            link: "/seller/orders",
        });

        res.json({
            success: true,
            message: "Delivery assignment rejected. The seller has been notified to reassign.",
        });
    } catch (error) {
        const message = error instanceof Error ? error.message : "Something went wrong";
        console.log(message);
        res.json({ success: false, message });
    }
};

// Complete Delivery with Customer OTP : POST /api/delivery/orders/:orderId/deliver
export const completeDeliveryOrder = async (req: Request, res: Response): Promise<void> => {
    try {
        const { orderId } = req.params;
        const { otp } = req.body;

        const partner = await resolveOrEnsurePartnerDoc(req);
        if (!partner) {
            res.json({ success: false, message: "Not Authorized" });
            return;
        }

        if (!otp || String(otp).trim().length !== 6) {
            res.json({ success: false, message: "Please enter the 6-digit delivery OTP" });
            return;
        }

        const order = await Order.findOne({
            _id: orderId,
            deliveryPartner: partner._id,
        });

        if (!order) {
            res.json({ success: false, message: "Assigned order not found" });
            return;
        }

        if (order.assignmentStatus === "pending") {
            res.json({
                success: false,
                message: "Please accept this delivery assignment before completing delivery.",
            });
            return;
        }

        if (order.status !== "Out for Delivery") {
            res.json({
                success: false,
                message: `Order cannot be delivered while status is ${order.status}`,
            });
            return;
        }

        if (order.deliveryOtp && String(otp).trim() !== String(order.deliveryOtp).trim()) {
            res.json({
                success: false,
                message: "Invalid OTP. Please confirm the 6-digit code with the customer.",
            });
            return;
        }

        order.status = "Delivered";
        order.isPaid = true;
        order.statusHistory.push({
            status: "Delivered",
            timestamp: new Date().toISOString(),
            note: `Delivered by ${partner.name} (OTP verified)`,
        });
        await order.save();

        const shortId = order._id.toString().slice(-6).toUpperCase();
        await Promise.all([
            createNotification({
                recipientRole: "customer",
                recipientId: String(order.userId),
                title: "Order Delivered",
                message: `Your order #${shortId} has been delivered by ${partner.name}. Enjoy!`,
                type: "delivery",
                link: `/orders/${order._id}`,
            }),
            createNotification({
                recipientRole: "seller",
                recipientId: order.sellerId || "broadcast",
                title: "Order Delivered",
                message: `Order #${shortId} was successfully delivered by ${partner.name}.`,
                type: "delivery",
                link: "/seller/orders",
            }),
        ]);

        const populated = await Order.findById(order._id)
            .select("-deliveryOtp")
            .populate("items.product address")
            .populate("userId", "name email phone")
            .populate("deliveryPartner", "name email phone vehicleType location isActive");

        res.json({
            success: true,
            message: "Delivery marked as completed!",
            order: populated,
        });
    } catch (error) {
        const message = error instanceof Error ? error.message : "Something went wrong";
        console.log(message);
        res.json({ success: false, message });
    }
};

// Cancel Delivery by Partner : POST /api/delivery/orders/:orderId/cancel
export const cancelDeliveryOrder = async (req: Request, res: Response): Promise<void> => {
    try {
        const { orderId } = req.params;
        const { reason } = req.body;

        const partner = await resolveOrEnsurePartnerDoc(req);
        if (!partner) {
            res.json({ success: false, message: "Not Authorized" });
            return;
        }

        const order = await Order.findOne({
            _id: orderId,
            deliveryPartner: partner._id,
        });

        if (!order) {
            res.json({ success: false, message: "Assigned order not found" });
            return;
        }

        if (order.assignmentStatus === "pending") {
            res.json({
                success: false,
                message: "Use Reject to decline a pending delivery assignment.",
            });
            return;
        }

        if (order.status === "Delivered" || order.status === "Cancelled") {
            res.json({
                success: false,
                message: `Order is already ${order.status}`,
            });
            return;
        }

        const trimmedReason = typeof reason === "string" ? reason.trim() : "";
        order.status = "Cancelled";
        order.statusHistory.push({
            status: "Cancelled",
            timestamp: new Date().toISOString(),
            note: trimmedReason
                ? `Cancelled by delivery partner (${partner.name}): ${trimmedReason}`
                : `Cancelled by delivery partner (${partner.name})`,
        });
        await order.save();

        const shortId = order._id.toString().slice(-6).toUpperCase();
        await Promise.all([
            createNotification({
                recipientRole: "customer",
                recipientId: String(order.userId),
                title: "Order Cancelled",
                message: trimmedReason
                    ? `Your order #${shortId} was cancelled by the delivery partner (${trimmedReason}).`
                    : `Your order #${shortId} was cancelled by the delivery partner.`,
                type: "delivery",
                link: `/orders/${order._id}`,
            }),
            createNotification({
                recipientRole: "seller",
                recipientId: order.sellerId || "broadcast",
                title: "Delivery Cancelled by Partner",
                message: trimmedReason
                    ? `Order #${shortId} was cancelled by ${partner.name} (${trimmedReason}).`
                    : `Order #${shortId} was cancelled by ${partner.name}.`,
                type: "delivery",
                link: "/seller/orders",
            }),
        ]);

        const populated = await Order.findById(order._id)
            .select("-deliveryOtp")
            .populate("items.product address")
            .populate("userId", "name email phone")
            .populate("deliveryPartner", "name email phone vehicleType location isActive");

        res.json({
            success: true,
            message: "Delivery cancelled",
            order: populated,
        });
    } catch (error) {
        const message = error instanceof Error ? error.message : "Something went wrong";
        console.log(message);
        res.json({ success: false, message });
    }
};
