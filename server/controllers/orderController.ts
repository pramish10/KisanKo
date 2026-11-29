import { Request, Response } from "express";
import Order from "../models/Order.js";
import Product from "../models/Product.js";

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
            .sort({ createdAt: -1 });

        res.json({ success: true, orders });
    } catch (error) {
        const message = error instanceof Error ? error.message : 'Something went wrong';
        res.json({ success: false, message });
    }
};
