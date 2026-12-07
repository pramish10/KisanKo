import { Request, Response } from "express";
import Stripe from "stripe";
import Order from "../models/Order.js";
import Product from "../models/Product.js";
import User from "../models/User.js";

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

        await Order.create({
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
        const origin = req.headers.origin || 'http://localhost:5173';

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
                await Order.findByIdAndUpdate(orderId, { isPaid: true });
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
            .sort({ createdAt: -1 });

        res.json({ success: true, orders });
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
            .populate('userId', 'name email')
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

        if (order.status === 'Delivered') {
            res.json({ success: false, message: 'Delivered orders cannot be cancelled' });
            return;
        }

        if (order.status === 'Cancelled') {
            res.json({ success: false, message: 'Order is already cancelled' });
            return;
        }

        const cancelNote =
            typeof reason === 'string' && reason.trim()
                ? `Cancelled by customer: ${reason.trim()}`
                : 'Cancelled by customer';

        order.status = 'Cancelled';
        order.statusHistory.push({
            status: 'Cancelled',
            timestamp: new Date().toISOString(),
            note: cancelNote,
        });

        await order.save();

        res.json({ success: true, message: 'Order cancelled successfully', order });
    } catch (error) {
        const message = error instanceof Error ? error.message : 'Something went wrong';
        res.json({ success: false, message });
    }
};
