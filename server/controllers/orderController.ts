import { Request, Response } from "express";
import bcrypt from "bcryptjs";
import Stripe from "stripe";
import Order from "../models/Order.js";
import Product from "../models/Product.js";
import User from "../models/User.js";
import Seller from "../models/Seller.js";
import DeliveryPartner, { type IDeliveryPartner } from "../models/DeliveryPartner.js";
import { createNotification } from "./notificationController.js";
import {
    calculateDistanceKm,
    DEFAULT_PARTNER_LOCATION,
    DEFAULT_STORE_LOCATION,
    isValidCoord,
} from "../utils/geo.js";

const cleanEnv = (value?: string): string =>
    (value || "").trim().replace(/^["']|["']$/g, "");

const resolveSellerPickupInfo = async (req: Request) => {
    const { sellerId, sellerEmail } = req.body || {};

    let sellerDoc = null;
    if (sellerId) {
        sellerDoc = await Seller.findById(sellerId).select("name shopName phone location");
    } else if (sellerEmail) {
        sellerDoc = await Seller.findOne({ email: String(sellerEmail).toLowerCase() }).select(
            "name shopName phone location"
        );
    }

    if (sellerDoc) {
        const hasValidLoc = isValidCoord(sellerDoc.location?.lat, sellerDoc.location?.lng);
        return {
            sellerId: sellerDoc._id.toString(),
            pickupLocation: {
                sellerName: sellerDoc.name || "Seller",
                shopName: sellerDoc.shopName || sellerDoc.name || "KisanKo Store",
                address: sellerDoc.location?.address || DEFAULT_STORE_LOCATION.address,
                phone: sellerDoc.phone || "",
                lat: hasValidLoc ? sellerDoc.location.lat : DEFAULT_STORE_LOCATION.lat,
                lng: hasValidLoc ? sellerDoc.location.lng : DEFAULT_STORE_LOCATION.lng,
            },
        };
    }

    return {
        sellerId: sellerEmail ? String(sellerEmail).toLowerCase() : "primary-seller",
        pickupLocation: {
            sellerName: "Primary Seller",
            shopName: "KisanKo Store",
            address: DEFAULT_STORE_LOCATION.address,
            phone: "+977 1-4528910",
            lat: DEFAULT_STORE_LOCATION.lat,
            lng: DEFAULT_STORE_LOCATION.lng,
        },
    };
};

const ensureEnvDeliveryPartnerDoc = async (): Promise<IDeliveryPartner | null> => {
    const envEmail = cleanEnv(process.env.DELIVERY_EMAIL).toLowerCase();
    if (!envEmail) return null;

    const existing = await DeliveryPartner.findOne({ email: envEmail });
    if (existing) return existing;

    const envPassword = cleanEnv(process.env.DELIVERY_PASSWORD) || "delivery123";
    const hashedPassword = await bcrypt.hash(envPassword, 10);

    return DeliveryPartner.create({
        name: "Primary Delivery Partner",
        email: envEmail,
        phone: "+977 980-0000000",
        vehicleType: "bike",
        location: { ...DEFAULT_PARTNER_LOCATION, updatedAt: null },
        password: hashedPassword,
        isActive: true,
    });
};

// Place Order COD : /api/order/cod
export const placeOrderCOD = async (req: Request, res: Response): Promise<void> => {
    try {
        const { userId, items, address } = req.body;

        if (!address || !Array.isArray(items) || items.length === 0) {
            res.json({ success: false, message: 'Invalid data' });
            return;
        }

        // Calculate Amount Using Items
        let subtotal = 0;
        for (const item of items) {
            const product = await Product.findById(item.product);
            if (!product) {
                res.json({ success: false, message: 'Product not found' });
                return;
            }
            subtotal += product.price * item.quantity;
        }

        // Add Delivery Fee (free over NPR 500) and Tax Charge (8%) matching KisanKo
        const deliveryFee = subtotal === 0 || subtotal >= 500 ? 0 : 50;
        const tax = Number((subtotal * 0.08).toFixed(2));
        const amount = Number((subtotal + deliveryFee + tax).toFixed(2));
        const deliveryOtp = String(Math.floor(100000 + Math.random() * 900000));

        const order = await Order.create({
            userId,
            items,
            subtotal,
            deliveryFee,
            tax,
            amount,
            total: amount,
            address,
            paymentType: 'COD',
            status: 'Placed',
            statusHistory: [
                {
                    status: 'Placed',
                    timestamp: new Date().toISOString(),
                    note: 'Order placed successfully',
                },
            ],
            deliveryOtp,
        });

        const shortId = order._id.toString().slice(-6).toUpperCase();
        await Promise.all([
            createNotification({
                recipientRole: "customer",
                recipientId: String(userId),
                title: "Order Placed",
                message: `Your COD order #${shortId} (NPR ${amount.toFixed(2)}) has been placed.`,
                type: "order",
                link: `/orders/${order._id}`,
            }),
            createNotification({
                recipientRole: "seller",
                recipientId: "broadcast",
                title: "New Customer Order",
                message: `Order #${shortId} for NPR ${amount.toFixed(2)} (COD) was placed.`,
                type: "order",
                link: "/seller/orders",
            }),
        ]);

        res.json({ success: true, message: 'Order Placed Successfully' });
    } catch (error) {
        const message = error instanceof Error ? error.message : 'Something went wrong';
        res.json({ success: false, message });
    }
};

// Place Order Stripe : /api/order/stripe
export const placeOrderStripe = async (req: Request, res: Response): Promise<void> => {
    try {
        const { userId, items, address } = req.body;
        const fallbackOrigin =
            (process.env.FRONTEND_URL || "")
                .split(",")
                .map((item) => item.trim().replace(/^["']|["']$/g, "").replace(/\/+$/, ""))
                .find(Boolean) ||
            (process.env.VERCEL ? 'https://kisan-ko.vercel.app' : 'http://localhost:5173');
        const origin = req.headers.origin || fallbackOrigin;

        if (!address || !Array.isArray(items) || items.length === 0) {
            res.json({ success: false, message: 'Invalid data' });
            return;
        }

        const productData: { name: string; price: number; quantity: number }[] = [];

        // Calculate Amount Using Items
        let subtotal = 0;
        for (const item of items) {
            const product = await Product.findById(item.product);
            if (!product) {
                res.json({ success: false, message: 'Product not found' });
                return;
            }
            productData.push({
                name: product.name,
                price: product.price,
                quantity: item.quantity,
            });
            subtotal += product.price * item.quantity;
        }

        // Add Delivery Fee (free over NPR 500) and Tax Charge (8%) matching KisanKo
        const deliveryFee = subtotal === 0 || subtotal >= 500 ? 0 : 50;
        const tax = Number((subtotal * 0.08).toFixed(2));
        const amount = Number((subtotal + deliveryFee + tax).toFixed(2));
        const deliveryOtp = String(Math.floor(100000 + Math.random() * 900000));

        const order = await Order.create({
            userId,
            items,
            subtotal,
            deliveryFee,
            tax,
            amount,
            total: amount,
            address,
            paymentType: 'Online',
            status: 'Placed',
            statusHistory: [
                {
                    status: 'Placed',
                    timestamp: new Date().toISOString(),
                    note: 'Order placed successfully',
                },
            ],
            deliveryOtp,
        });

        if (!process.env.STRIPE_SECRET_KEY) {
            res.json({ success: false, message: 'Stripe secret key is not configured' });
            return;
        }

        // Stripe Gateway Initialize
        const stripeInstance = new Stripe(process.env.STRIPE_SECRET_KEY);
        const currency = (process.env.STRIPE_CURRENCY || 'usd').toLowerCase();

        // Create line items for Stripe
        const line_items: Stripe.Checkout.SessionCreateParams.LineItem[] = productData.map((item) => ({
            price_data: {
                currency,
                product_data: {
                    name: item.name,
                },
                unit_amount: Math.round((item.price + item.price * 0.08) * 100),
            },
            quantity: item.quantity,
        }));

        if (deliveryFee > 0) {
            line_items.push({
                price_data: {
                    currency,
                    product_data: {
                        name: 'Delivery Fee',
                    },
                    unit_amount: Math.round(deliveryFee * 100),
                },
                quantity: 1,
            });
        }

        // Create session
        const session = await stripeInstance.checkout.sessions.create({
            line_items,
            mode: 'payment',
            success_url: `${origin}/loader?next=orders`,
            cancel_url: `${origin}/checkout`,
            metadata: {
                orderId: order._id.toString(),
                userId,
            },
        });

        res.json({ success: true, url: session.url });
    } catch (error) {
        const message = error instanceof Error ? error.message : 'Something went wrong';
        res.json({ success: false, message });
    }
};

// Stripe Webhooks to Verify Payments Action : /stripe
export const stripeWebhooks = async (req: Request, res: Response): Promise<void> => {
    // Stripe Gateway Initialize
    const stripeInstance = new Stripe(process.env.STRIPE_SECRET_KEY as string);

    const sig = req.headers['stripe-signature'] as string;
    let event: Stripe.Event;

    try {
        event = stripeInstance.webhooks.constructEvent(
            req.body,
            sig,
            process.env.STRIPE_WEBHOOK_SECRET as string
        );
    } catch (error) {
        const message = error instanceof Error ? error.message : 'Something went wrong';
        res.status(400).send(`Webhook Error: ${message}`);
        return;
    }

    // Handle the event
    switch (event.type) {
        case 'payment_intent.succeeded': {
            const paymentIntent = event.data.object as Stripe.PaymentIntent;
            const paymentIntentId = paymentIntent.id;

            // Getting Session Metadata
            const session = await stripeInstance.checkout.sessions.list({
                payment_intent: paymentIntentId,
            });

            const { orderId, userId } = session.data[0]?.metadata || {};

            // Mark Payment as Paid
            if (orderId) {
                const paidOrder = await Order.findByIdAndUpdate(
                    orderId,
                    { isPaid: true },
                    { new: true }
                );
                if (paidOrder) {
                    const shortId = paidOrder._id.toString().slice(-6).toUpperCase();
                    await Promise.all([
                        createNotification({
                            recipientRole: "customer",
                            recipientId: String(paidOrder.userId),
                            title: "Payment Confirmed",
                            message: `Payment received for order #${shortId} (NPR ${paidOrder.total.toFixed(2)}).`,
                            type: "order",
                            link: `/orders/${paidOrder._id}`,
                        }),
                        createNotification({
                            recipientRole: "seller",
                            recipientId: "broadcast",
                            title: "New Paid Order",
                            message: `Online order #${shortId} for NPR ${paidOrder.total.toFixed(2)} has been paid.`,
                            type: "order",
                            link: "/seller/orders",
                        }),
                    ]);
                }
            }
            // Clear user cart
            if (userId) {
                await User.findByIdAndUpdate(userId, { cartItems: {} });
            }
            break;
        }
        case 'payment_intent.payment_failed': {
            const paymentIntent = event.data.object as Stripe.PaymentIntent;
            const paymentIntentId = paymentIntent.id;

            // Getting Session Metadata
            const session = await stripeInstance.checkout.sessions.list({
                payment_intent: paymentIntentId,
            });

            const { orderId } = session.data[0]?.metadata || {};
            if (orderId) {
                await Order.findByIdAndDelete(orderId);
            }
            break;
        }
        default:
            console.error(`Unhandled event type ${event.type}`);
            break;
    }

    res.json({ received: true });
};

// Get Orders by User ID : /api/order/user
export const getUserOrders = async (req: Request, res: Response): Promise<void> => {
    try {
        const { userId } = req.body;
        const orders = await Order.find({
            userId,
            $or: [{ paymentType: 'COD' }, { isPaid: true }],
        })
            .populate('items.product address')
            .populate('deliveryPartner', 'name email phone vehicleType location isActive isAvailable')
            .sort({ createdAt: -1 })
            .lean();

        // Enforce privacy:
        // 1. Customer must never receive seller pickupLocation coordinates/details
        // 2. Customer can only see rider live location once marked "Out for Delivery" and accepted
        const sanitizedOrders = orders.map((order) => {
            const canSeeRiderLocation =
                order.status === 'Out for Delivery' && order.assignmentStatus !== 'pending';
            const rawPartner =
                order.deliveryPartner && typeof order.deliveryPartner === 'object'
                    ? (order.deliveryPartner as unknown as Record<string, unknown>)
                    : null;

            const safePartner = rawPartner
                ? {
                      _id: rawPartner._id,
                      name: rawPartner.name,
                      email: rawPartner.email,
                      phone: rawPartner.phone,
                      vehicleType: rawPartner.vehicleType,
                      isActive: rawPartner.isActive,
                      ...(canSeeRiderLocation && rawPartner.location
                          ? { location: rawPartner.location }
                          : {}),
                  }
                : null;

            const { pickupLocation: _omitPickup, ...rest } = order;
            void _omitPickup;

            return {
                ...rest,
                deliveryPartner: safePartner,
                liveLocation: canSeeRiderLocation ? order.liveLocation : undefined,
            };
        });

        res.json({ success: true, orders: sanitizedOrders });
    } catch (error) {
        const message = error instanceof Error ? error.message : 'Something went wrong';
        res.json({ success: false, message });
    }
};

// Get All Orders (for seller / admin) : /api/order/seller
export const getAllOrders = async (_req: Request, res: Response): Promise<void> => {
    try {
        const orders = await Order.find({
            $or: [{ paymentType: 'COD' }, { isPaid: true }],
        })
            .populate('items.product address')
            .populate('userId', 'name email phone')
            .populate('deliveryPartner', 'name email phone vehicleType location isActive isAvailable')
            .sort({ createdAt: -1 });

        res.json({ success: true, orders });
    } catch (error) {
        const message = error instanceof Error ? error.message : 'Something went wrong';
        res.json({ success: false, message });
    }
};

// Cancel Order (by Customer) : /api/order/cancel
export const cancelOrder = async (req: Request, res: Response): Promise<void> => {
    try {
        const { userId, orderId, reason } = req.body;

        if (!orderId) {
            res.json({ success: false, message: 'Order ID is required' });
            return;
        }

        const order = await Order.findOne({ _id: orderId, userId });

        if (!order) {
            res.json({ success: false, message: 'Order not found' });
            return;
        }

        if (order.status === 'Out for Delivery') {
            res.json({
                success: false,
                message: 'Orders that are out for delivery cannot be cancelled',
            });
            return;
        }

        if (order.status === 'Delivered') {
            res.json({ success: false, message: 'Delivered orders cannot be cancelled' });
            return;
        }

        if (order.status === 'Cancelled') {
            res.json({ success: false, message: 'Order is already cancelled' });
            return;
        }

        const cancellableStatuses = ['Placed', 'Confirmed', 'Packed'];
        if (!cancellableStatuses.includes(order.status)) {
            res.json({
                success: false,
                message: 'This order can no longer be cancelled',
            });
            return;
        }

        const cancelNote =
            typeof reason === 'string' && reason.trim()
                ? `Cancelled by customer: ${reason.trim()}`
                : 'Cancelled by customer';

        const updatedOrder = await Order.findOneAndUpdate(
            {
                _id: orderId,
                userId,
                status: { $in: cancellableStatuses },
            },
            {
                $set: { status: 'Cancelled' },
                $push: {
                    statusHistory: {
                        status: 'Cancelled',
                        timestamp: new Date().toISOString(),
                        note: cancelNote,
                    },
                },
            },
            { new: true }
        );

        if (!updatedOrder) {
            res.json({
                success: false,
                message: 'Order can no longer be cancelled because its status has changed',
            });
            return;
        }

        const shortId = updatedOrder._id.toString().slice(-6).toUpperCase();
        await Promise.all([
            createNotification({
                recipientRole: "customer",
                recipientId: String(userId),
                title: "Order Cancelled",
                message: `Your order #${shortId} has been cancelled.`,
                type: "order",
                link: `/orders/${updatedOrder._id}`,
            }),
            createNotification({
                recipientRole: "seller",
                recipientId: "broadcast",
                title: "Order Cancelled by Customer",
                message: `Order #${shortId} was cancelled by the customer.`,
                type: "order",
                link: "/seller/orders",
            }),
        ]);

        res.json({ success: true, message: 'Order cancelled successfully', order: updatedOrder });
    } catch (error) {
        const message = error instanceof Error ? error.message : 'Something went wrong';
        res.json({ success: false, message });
    }
};

// Get Nearest Active Delivery Partners (for Seller Out-for-Delivery dispatch) : /api/order/delivery-partners
export const getNearestDeliveryPartners = async (req: Request, res: Response): Promise<void> => {
    try {
        const { pickupLocation } = await resolveSellerPickupInfo(req);

        // Fetch ONLY active & currently available DB delivery partners
        const envDeliveryEmail = cleanEnv(process.env.DELIVERY_EMAIL).toLowerCase();
        const [dbPartners, envExistsInDb] = await Promise.all([
            DeliveryPartner.find({ isActive: true, isAvailable: { $ne: false } })
                .select("-password")
                .lean(),
            envDeliveryEmail
                ? DeliveryPartner.exists({ email: envDeliveryEmail })
                : Promise.resolve(null),
        ]);

        const envAlreadyInDb = envDeliveryEmail ? Boolean(envExistsInDb) : true;

        // Count active assigned deliveries per partner
        const activeCounts = await Order.aggregate([
            {
                $match: {
                    deliveryPartner: { $ne: null },
                    status: { $nin: ["Delivered", "Cancelled"] },
                },
            },
            { $group: { _id: "$deliveryPartner", count: { $sum: 1 } } },
        ]);

        const activeCountMap = new Map<string, number>();
        for (const entry of activeCounts) {
            if (entry._id) {
                activeCountMap.set(String(entry._id), entry.count);
            }
        }

        const formattedPartners = dbPartners.map((partner) => {
            const hasValidLoc = isValidCoord(partner.location?.lat, partner.location?.lng);
            const lat = hasValidLoc ? partner.location!.lat : DEFAULT_PARTNER_LOCATION.lat;
            const lng = hasValidLoc ? partner.location!.lng : DEFAULT_PARTNER_LOCATION.lng;
            const distanceKm = calculateDistanceKm(pickupLocation.lat, pickupLocation.lng, lat, lng);

            return {
                _id: String(partner._id),
                name: partner.name,
                email: partner.email,
                phone: partner.phone || "",
                vehicleType: partner.vehicleType || "bike",
                isActive: partner.isActive,
                isAvailable: partner.isAvailable !== false,
                location: {
                    address: partner.location?.address || DEFAULT_PARTNER_LOCATION.address,
                    lat,
                    lng,
                    updatedAt: partner.location?.updatedAt || null,
                },
                hasLiveLocation: Boolean(partner.location?.updatedAt),
                activeDeliveries: activeCountMap.get(String(partner._id)) || 0,
                distanceKm,
            };
        });

        // Include primary env delivery partner if configured and not yet persisted in MongoDB
        if (envDeliveryEmail && !envAlreadyInDb) {
            const lat = DEFAULT_PARTNER_LOCATION.lat;
            const lng = DEFAULT_PARTNER_LOCATION.lng;
            formattedPartners.push({
                _id: "primary-delivery",
                name: "Primary Delivery Partner",
                email: envDeliveryEmail,
                phone: "",
                vehicleType: "bike",
                isActive: true,
                isAvailable: true,
                location: {
                    address: DEFAULT_PARTNER_LOCATION.address,
                    lat,
                    lng,
                    updatedAt: null,
                },
                hasLiveLocation: false,
                activeDeliveries: 0,
                distanceKm: calculateDistanceKm(pickupLocation.lat, pickupLocation.lng, lat, lng),
            });
        }

        formattedPartners.sort((a, b) => a.distanceKm - b.distanceKm);

        res.json({
            success: true,
            pickupLocation,
            partners: formattedPartners,
        });
    } catch (error) {
        const message = error instanceof Error ? error.message : "Something went wrong";
        res.json({ success: false, message });
    }
};

// Update Order Status (by Seller) : /api/order/status
export const updateOrderStatus = async (req: Request, res: Response): Promise<void> => {
    try {
        const {
            orderId,
            status,
            deliveryMode,
            deliveryPartnerId,
            nearbyRadiusKm,
            reason,
        } = req.body;

        const allowedSellerStatuses = ["Packed", "Out for Delivery", "Cancelled"];

        if (!orderId || !status || !allowedSellerStatuses.includes(status)) {
            res.json({
                success: false,
                message: "Valid order ID and status (Packed, Out for Delivery, or Cancelled) are required",
            });
            return;
        }

        const order = await Order.findById(orderId);
        if (!order) {
            res.json({ success: false, message: "Order not found" });
            return;
        }

        if (order.status === "Delivered") {
            res.json({ success: false, message: "Delivered orders cannot be modified" });
            return;
        }

        if (order.status === "Cancelled") {
            res.json({ success: false, message: "Order is already cancelled" });
            return;
        }

        // Enforce staged seller transitions:
        // Placed/Confirmed -> Packed | Cancelled
        // Packed -> Out for Delivery | Cancelled
        // Out for Delivery -> Out for Delivery (reassign if unassigned) | Cancelled
        if (status === "Packed" && order.status !== "Placed" && order.status !== "Confirmed") {
            res.json({
                success: false,
                message: "Only newly placed orders can be marked as Packed",
            });
            return;
        }

        if (
            status === "Out for Delivery" &&
            order.status !== "Packed" &&
            !(
                order.status === "Out for Delivery" &&
                (!order.deliveryPartner ||
                    order.assignmentStatus === "pending" ||
                    order.assignmentStatus === "rejected")
            )
        ) {
            res.json({
                success: false,
                message: "Order must be Packed before switching to Out for Delivery",
            });
            return;
        }

        const { sellerId, pickupLocation } = await resolveSellerPickupInfo(req);
        order.sellerId = sellerId;
        order.pickupLocation = pickupLocation;

        const shortId = order._id.toString().slice(-6).toUpperCase();
        const tasks: Promise<unknown>[] = [];

        if (status === "Packed") {
            order.status = "Packed";
            order.statusHistory.push({
                status: "Packed",
                timestamp: new Date().toISOString(),
                note: `Order packed by ${pickupLocation.shopName} and getting ready for delivery`,
            });

            tasks.push(
                createNotification({
                    recipientRole: "customer",
                    recipientId: String(order.userId),
                    title: "Order Packed",
                    message: `Your order #${shortId} is packed and on the way to delivery.`,
                    type: "order",
                    link: `/orders/${order._id}`,
                })
            );
        } else if (status === "Cancelled") {
            const prevPartnerId = order.deliveryPartner ? String(order.deliveryPartner) : null;
            const cancelNote =
                typeof reason === "string" && reason.trim()
                    ? `Cancelled by seller: ${reason.trim()}`
                    : "Cancelled by seller";

            order.status = "Cancelled";
            order.statusHistory.push({
                status: "Cancelled",
                timestamp: new Date().toISOString(),
                note: cancelNote,
            });

            tasks.push(
                createNotification({
                    recipientRole: "customer",
                    recipientId: String(order.userId),
                    title: "Order Cancelled",
                    message:
                        typeof reason === "string" && reason.trim()
                            ? `Your order #${shortId} was cancelled by the seller (${reason.trim()}).`
                            : `Your order #${shortId} was cancelled by the seller.`,
                    type: "order",
                    link: `/orders/${order._id}`,
                })
            );

            if (prevPartnerId) {
                tasks.push(
                    createNotification({
                        recipientRole: "delivery",
                        recipientId: prevPartnerId,
                        title: "Assigned Order Cancelled",
                        message: `Order #${shortId} was cancelled by the seller.`,
                        type: "delivery",
                        link: "/delivery",
                    })
                );
            }
        } else if (status === "Out for Delivery") {
            const mode = deliveryMode === "manual" ? "manual" : "auto";

            if (mode === "manual") {
                if (!deliveryPartnerId) {
                    res.json({
                        success: false,
                        message: "Please select a delivery partner for manual dispatch",
                    });
                    return;
                }

                let partner: IDeliveryPartner | null = null;
                if (deliveryPartnerId === "primary-delivery") {
                    partner = await ensureEnvDeliveryPartnerDoc();
                } else {
                    partner = await DeliveryPartner.findOne({
                        _id: deliveryPartnerId,
                        isActive: true,
                    });
                }

                if (!partner || !partner.isActive) {
                    res.json({
                        success: false,
                        message: "Selected delivery partner is unavailable",
                    });
                    return;
                }

                if (partner.isAvailable === false) {
                    res.json({
                        success: false,
                        message: `${partner.name} is currently Inactive and cannot be assigned. Please select an Active delivery partner.`,
                    });
                    return;
                }

                const prevPendingPartnerId =
                    order.deliveryPartner &&
                    order.assignmentStatus === "pending" &&
                    String(order.deliveryPartner) !== String(partner._id)
                        ? String(order.deliveryPartner)
                        : null;

                order.status = "Out for Delivery";
                order.deliveryMode = "manual";
                order.deliveryPartner = partner._id;
                order.assignmentStatus = "pending";
                order.acceptedAt = null;
                order.liveLocation = { lat: 0, lng: 0, updatedAt: "" };
                order.statusHistory.push({
                    status: "Out for Delivery",
                    timestamp: new Date().toISOString(),
                    note: `Out for delivery — assigned to ${partner.name} (awaiting rider acceptance)`,
                });

                tasks.push(
                    createNotification({
                        recipientRole: "customer",
                        recipientId: String(order.userId),
                        title: "Order Out for Delivery",
                        message: `Your order #${shortId} is marked for delivery. Waiting for delivery partner confirmation.`,
                        type: "delivery",
                        link: `/orders/${order._id}`,
                    }),
                    createNotification({
                        recipientRole: "delivery",
                        recipientId: partner._id.toString(),
                        title: "New Delivery Request",
                        message: `Order #${shortId} from ${pickupLocation.shopName} has been assigned to you. Accept or reject in your Delivery Portal.`,
                        type: "delivery",
                        link: "/delivery",
                    })
                );

                if (prevPendingPartnerId) {
                    tasks.push(
                        createNotification({
                            recipientRole: "delivery",
                            recipientId: prevPendingPartnerId,
                            title: "Delivery Request Reassigned",
                            message: `Order #${shortId} was reassigned to another delivery partner.`,
                            type: "delivery",
                            link: "/delivery",
                        })
                    );
                }
            } else {
                // Automatic nearby broadcast mode
                const parsedRadius = Number(nearbyRadiusKm);
                const radiusKm =
                    Number.isFinite(parsedRadius) && parsedRadius >= 1 && parsedRadius <= 100
                        ? parsedRadius
                        : 15;

                order.status = "Out for Delivery";
                order.deliveryMode = "auto";
                order.deliveryPartner = null;
                order.assignmentStatus = "";
                order.acceptedAt = null;
                order.liveLocation = { lat: 0, lng: 0, updatedAt: "" };
                order.nearbyRadiusKm = radiusKm;
                order.statusHistory.push({
                    status: "Out for Delivery",
                    timestamp: new Date().toISOString(),
                    note: `Out for delivery — open to nearby active delivery partners within ${radiusKm} km`,
                });

                tasks.push(
                    createNotification({
                        recipientRole: "customer",
                        recipientId: String(order.userId),
                        title: "Order Out for Delivery",
                        message: `Your order #${shortId} is out for delivery. Finding a nearby delivery partner.`,
                        type: "delivery",
                        link: `/orders/${order._id}`,
                    })
                );

                // Notify active & available delivery partners within radius
                const activePartners = await DeliveryPartner.find({
                    isActive: true,
                    isAvailable: { $ne: false },
                }).select("_id location");
                const nearbyPartners = activePartners.filter((p) => {
                    const pLat = isValidCoord(p.location?.lat, p.location?.lng)
                        ? p.location.lat
                        : DEFAULT_PARTNER_LOCATION.lat;
                    const pLng = isValidCoord(p.location?.lat, p.location?.lng)
                        ? p.location.lng
                        : DEFAULT_PARTNER_LOCATION.lng;
                    const dist = calculateDistanceKm(
                        pickupLocation.lat,
                        pickupLocation.lng,
                        pLat,
                        pLng
                    );
                    return dist <= radiusKm;
                });

                if (nearbyPartners.length > 0) {
                    for (const partner of nearbyPartners) {
                        tasks.push(
                            createNotification({
                                recipientRole: "delivery",
                                recipientId: partner._id.toString(),
                                title: "Nearby Order Ready for Pickup",
                                message: `Order #${shortId} from ${pickupLocation.shopName} is available nearby. Tap to view map & accept.`,
                                type: "delivery",
                                link: "/delivery",
                            })
                        );
                    }
                } else {
                    tasks.push(
                        createNotification({
                            recipientRole: "delivery",
                            recipientId: "broadcast",
                            title: "Nearby Order Ready for Pickup",
                            message: `Order #${shortId} from ${pickupLocation.shopName} is ready for delivery.`,
                            type: "delivery",
                            link: "/delivery",
                        })
                    );
                }
            }
        }

        await order.save();
        await Promise.all(tasks);

        const populatedOrder = await Order.findById(order._id)
            .populate("items.product address")
            .populate("userId", "name email phone")
            .populate("deliveryPartner", "name email phone vehicleType location isActive isAvailable");

        res.json({
            success: true,
            message:
                status === "Packed"
                    ? "Order marked as Packed and customer notified"
                    : status === "Cancelled"
                      ? "Order cancelled and customer notified"
                      : order.deliveryMode === "manual"
                        ? "Delivery request sent to partner — awaiting acceptance"
                        : "Order dispatched to nearby active delivery partners",
            order: populatedOrder,
        });
    } catch (error) {
        const message = error instanceof Error ? error.message : "Something went wrong";
        res.json({ success: false, message });
    }
};
