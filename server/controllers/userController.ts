import { Request, Response } from "express";
import User from "../models/User.js";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";

// Register User : /api/user/register
export const register = async (req: Request, res: Response): Promise<void> => {
    try {
        const { name, email, password } = req.body;

        if (!name || !email || !password) {
            res.json({ success: false, message: 'Missing Details' });
            return;
        }

        const existingUser = await User.findOne({ email });

        if (existingUser) {
            res.json({ success: false, message: 'User already exists' });
            return;
        }

        const hashedPassword = await bcrypt.hash(password, 10);

        const user = await User.create({ name, email, password: hashedPassword });

        const token = jwt.sign({ id: user._id }, process.env.JWT_SECRET as string, { expiresIn: '7d' });

        res.cookie('token', token, {
            httpOnly: true, // Prevent JavaScript to access cookie
            secure: process.env.NODE_ENV === 'production', // Use secure cookies in production
            sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'strict', // CSRF protection
            maxAge: 7 * 24 * 60 * 60 * 1000, // Cookie expiration time
        });

        res.json({ success: true, user: { email: user.email, name: user.name } });
    } catch (error) {
        const message = error instanceof Error ? error.message : 'Something went wrong';
        console.log(message);
        res.json({ success: false, message });
    }
};

// Login User : /api/user/login
export const login = async (req: Request, res: Response): Promise<void> => {
    try {
        const { email, password } = req.body;

        if (!email || !password) {
            res.json({ success: false, message: 'Email and password are required' });
            return;
        }

        const user = await User.findOne({ email });

        if (!user) {
            res.json({ success: false, message: 'Invalid email or password' });
            return;
        }

        const isMatch = await bcrypt.compare(password, user.password);

        if (!isMatch) {
            res.json({ success: false, message: 'Invalid email or password' });
            return;
        }

        const token = jwt.sign({ id: user._id }, process.env.JWT_SECRET as string, { expiresIn: '7d' });

        res.cookie('token', token, {
            httpOnly: true,
            secure: process.env.NODE_ENV === 'production',
            sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'strict',
            maxAge: 7 * 24 * 60 * 60 * 1000,
        });

        res.json({ success: true, user: { email: user.email, name: user.name } });
    } catch (error) {
        const message = error instanceof Error ? error.message : 'Something went wrong';
        console.log(message);
        res.json({ success: false, message });
    }
};

// Check Auth : /api/user/is-auth
export const isAuth = async (req: Request, res: Response): Promise<void> => {
    try {
        const { userId } = req.body;
        const user = await User.findById(userId).select('-password');
        res.json({ success: true, user });
    } catch (error) {
        const message = error instanceof Error ? error.message : 'Something went wrong';
        console.log(message);
        res.json({ success: false, message });
    }
};

// Logout User : /api/user/logout
export const logout = async (_req: Request, res: Response): Promise<void> => {
    try {
        res.clearCookie('token', {
            httpOnly: true,
            secure: process.env.NODE_ENV === 'production',
            sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'strict',
        });

        res.json({ success: true, message: 'Logged Out' });
    } catch (error) {
        const message = error instanceof Error ? error.message : 'Something went wrong';
        console.log(message);
        res.json({ success: false, message });
    }
};
