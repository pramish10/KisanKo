import { Request, Response } from "express";
import jwt from "jsonwebtoken";

const isProduction = process.env.NODE_ENV === 'production' || Boolean(process.env.VERCEL);

const cookieOptions = {
    httpOnly: true,
    secure: isProduction,
    sameSite: (isProduction ? 'none' : 'strict') as 'none' | 'strict',
};

// Login Delivery Partner : /api/delivery/login
export const deliveryLogin = async (req: Request, res: Response): Promise<void> => {
    try {
        const { email, password } = req.body;
        const deliveryEmail = process.env.DELIVERY_EMAIL?.trim();
        const deliveryPassword = process.env.DELIVERY_PASSWORD;

        if (
            deliveryEmail &&
            deliveryPassword &&
            typeof email === 'string' &&
            password === deliveryPassword &&
            email.trim().toLowerCase() === deliveryEmail.toLowerCase()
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
        } else {
            res.json({ success: false, message: 'Invalid Credentials' });
        }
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
