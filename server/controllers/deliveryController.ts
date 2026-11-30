import { Request, Response } from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import DeliveryPartner from "../models/DeliveryPartner.js";

const isProduction = process.env.NODE_ENV === 'production' || Boolean(process.env.VERCEL);

const cleanEnv = (value?: string): string =>
    (value || '').trim().replace(/^["']|["']$/g, '');

const cookieOptions = {
    httpOnly: true,
    secure: isProduction,
    sameSite: (isProduction ? 'none' : 'strict') as 'none' | 'strict',
};

// Login Delivery Partner : /api/delivery/login
export const deliveryLogin = async (req: Request, res: Response): Promise<void> => {
    try {
        const { email, password } = req.body;
        const normalizedEmail = typeof email === 'string' ? email.trim().toLowerCase() : '';
        const deliveryEmail = cleanEnv(process.env.DELIVERY_EMAIL);
        const deliveryPassword = cleanEnv(process.env.DELIVERY_PASSWORD);

        if (
            deliveryEmail &&
            deliveryPassword &&
            normalizedEmail &&
            password === deliveryPassword &&
            normalizedEmail === deliveryEmail.toLowerCase()
        ) {
            const token = jwt.sign(
                { email: deliveryEmail, role: 'delivery' },
                process.env.JWT_SECRET as string,
                { expiresIn: '7d' }
            );

            res.cookie('deliveryToken', token, {
                ...cookieOptions,
                maxAge: 7 * 24 * 60 * 60 * 1000,
            });

            res.json({ success: true, message: 'Logged In' });
            return;
        }

        // Also check admin-managed DeliveryPartner accounts in MongoDB
        if (normalizedEmail && typeof password === 'string') {
            const partner = await DeliveryPartner.findOne({ email: normalizedEmail });
            if (partner) {
                if (!partner.isActive) {
                    res.json({ success: false, message: 'Delivery account is deactivated. Contact admin.' });
                    return;
                }
                const isMatch = await bcrypt.compare(password, partner.password);
                if (isMatch) {
                    const token = jwt.sign(
                        { deliveryId: partner._id.toString(), email: partner.email, role: 'delivery' },
                        process.env.JWT_SECRET as string,
                        { expiresIn: '7d' }
                    );

                    res.cookie('deliveryToken', token, {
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

// Delivery Partner isAuth : /api/delivery/is-auth
export const isDeliveryAuth = async (_req: Request, res: Response): Promise<void> => {
    try {
        res.json({ success: true });
    } catch (error) {
        const message = error instanceof Error ? error.message : 'Something went wrong';
        console.log(message);
        res.json({ success: false, message });
    }
};

// Logout Delivery Partner : /api/delivery/logout
export const deliveryLogout = async (_req: Request, res: Response): Promise<void> => {
    try {
        res.clearCookie('deliveryToken', cookieOptions);

        res.json({ success: true, message: 'Logged Out' });
    } catch (error) {
        const message = error instanceof Error ? error.message : 'Something went wrong';
        console.log(message);
        res.json({ success: false, message });
    }
};
