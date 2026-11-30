import { Request, Response } from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import Order from "../models/Order.js";
import Product from "../models/Product.js";
import User from "../models/User.js";
import Seller from "../models/Seller.js";

const isProduction = process.env.NODE_ENV === 'production' || Boolean(process.env.VERCEL);

const cleanEnv = (value?: string): string =>
    (value || '').trim().replace(/^["']|["']$/g, '');

const cookieOptions = {
    httpOnly: true,
    secure: isProduction,
    sameSite: (isProduction ? 'none' : 'strict') as 'none' | 'strict',
};

// Login Seller : /api/seller/login
export const sellerLogin = async (req: Request, res: Response): Promise<void> => {
    try {
        const { email, password } = req.body;
        const normalizedEmail = typeof email === 'string' ? email.trim().toLowerCase() : '';
        const sellerEmail = cleanEnv(process.env.SELLER_EMAIL);
        const sellerPassword = cleanEnv(process.env.SELLER_PASSWORD);

        if (
            sellerEmail &&
            sellerPassword &&
            normalizedEmail &&
            password === sellerPassword &&
            normalizedEmail === sellerEmail.toLowerCase()
        ) {
            const token = jwt.sign({ email: sellerEmail }, process.env.JWT_SECRET as string, { expiresIn: '7d' });

            res.cookie('sellerToken', token, {
                ...cookieOptions,
                maxAge: 7 * 24 * 60 * 60 * 1000,
            });

            res.json({ success: true, message: 'Logged In' });
            return;
        }

        // Also check admin-managed Seller accounts in MongoDB
        if (normalizedEmail && typeof password === 'string') {
            const seller = await Seller.findOne({ email: normalizedEmail });
            if (seller) {
                if (!seller.isActive) {
                    res.json({ success: false, message: 'Seller account is deactivated. Contact admin.' });
                    return;
                }
                const isMatch = await bcrypt.compare(password, seller.password);
                if (isMatch) {
                    const token = jwt.sign(
                        { sellerId: seller._id.toString(), email: seller.email },
                        process.env.JWT_SECRET as string,
                        { expiresIn: '7d' }
                    );

                    res.cookie('sellerToken', token, {
                        ...cookieOptions,
                        maxAge: 7 * 24 * 60 * 60 * 1000,
                    });

                    res.json({ success: true, message: 'Logged In' });
                    return;
                }
            }
        }

        res.json({ success: false, message: 'Invalid Credentials' });
    } catch (error) {
        const message = error instanceof Error ? error.message : 'Something went wrong';
        console.log(message);
        res.json({ success: false, message });
    }
};

// Seller isAuth : /api/seller/is-auth
export const isSellerAuth = async (_req: Request, res: Response): Promise<void> => {
    try {
        res.json({ success: true });
    } catch (error) {
        const message = error instanceof Error ? error.message : 'Something went wrong';
        console.log(message);
        res.json({ success: false, message });
    }
};

// Logout Seller : /api/seller/logout
export const sellerLogout = async (_req: Request, res: Response): Promise<void> => {
    try {
        res.clearCookie('sellerToken', cookieOptions);

        res.json({ success: true, message: 'Logged Out' });
    } catch (error) {
        const message = error instanceof Error ? error.message : 'Something went wrong';
        console.log(message);
        res.json({ success: false, message });
    }
};

// Seller Dashboard Stats : /api/seller/dashboard
export const sellerDashboard = async (_req: Request, res: Response): Promise<void> => {
    try {
        const validOrderFilter = { $or: [{ paymentType: 'COD' }, { isPaid: true }] };

        const [totalOrders, totalUsers, totalProducts, outOfStock, recentOrders] = await Promise.all([
            Order.countDocuments(validOrderFilter),
            User.countDocuments(),
            Product.countDocuments(),
            Product.countDocuments({ $or: [{ inStock: false }, { stock: { $lte: 0 } }] }),
            Order.find(validOrderFilter)
                .populate('items.product address')
                .populate('userId', 'name email')
                .sort({ createdAt: -1 })
                .limit(5),
        ]);

        res.json({
            success: true,
            stats: {
                totalOrders,
                totalUsers,
                totalProducts,
                outOfStock,
                recentOrders,
            },
        });
    } catch (error) {
        const message = error instanceof Error ? error.message : 'Something went wrong';
        console.log(message);
        res.json({ success: false, message });
    }
};
