import { Request, Response } from "express";
import User from "../models/User.js";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { createNotification } from "./notificationController.js";
import { authCookieOptions as cookieOptions, clearOtherAuthCookies } from "../configs/authCookies.js";

// Register User : /api/user/register
export const register = async (req: Request, res: Response): Promise<void> => {
    try {
        const { name, email, password, phone } = req.body;

        if (!name || !email || !password) {
            res.json({ success: false, message: 'Missing Details' });
            return;
        }

        const normalizedEmail = String(email).trim().toLowerCase();
        const existingUser = await User.findOne({ email: normalizedEmail });

        if (existingUser) {
            res.json({ success: false, message: 'User already exists' });
            return;
        }

        const hashedPassword = await bcrypt.hash(password, 10);

        const user = await User.create({
            name: String(name).trim(),
            email: normalizedEmail,
            phone: phone ? String(phone).trim() : '',
            password: hashedPassword,
        });

        res.json({
            success: true,
            message: 'Account created successfully! Please sign in.',
            user: { email: user.email, name: user.name },
        });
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

        const normalizedEmail = String(email).trim().toLowerCase();
        const user = await User.findOne({ email: normalizedEmail });

        if (!user) {
            res.json({ success: false, message: 'Invalid email or password' });
            return;
        }

        if (user.isActive === false) {
            res.json({ success: false, message: 'Your account has been deactivated. Contact admin.' });
            return;
        }

        const isMatch = await bcrypt.compare(password, user.password);

        if (!isMatch) {
            res.json({ success: false, message: 'Invalid email or password' });
            return;
        }

        const token = jwt.sign({ id: user._id }, process.env.JWT_SECRET as string, { expiresIn: '7d' });

        clearOtherAuthCookies(res, 'token');
        res.cookie('token', token, {
            ...cookieOptions,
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
        res.clearCookie('token', cookieOptions);

        res.json({ success: true, message: 'Logged Out' });
    } catch (error) {
        const message = error instanceof Error ? error.message : 'Something went wrong';
        console.log(message);
        res.json({ success: false, message });
    }
};

// Update User Profile : /api/user/profile
export const updateProfile = async (req: Request, res: Response): Promise<void> => {
    try {
        const { userId, name, email, phone } = req.body;

        const trimmedName = typeof name === 'string' ? name.trim() : '';
        const trimmedEmail = typeof email === 'string' ? email.trim().toLowerCase() : '';
        const trimmedPhone = typeof phone === 'string' ? phone.trim() : '';

        if (!trimmedName || !trimmedEmail) {
            res.json({ success: false, message: 'Name and email are required' });
            return;
        }

        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailRegex.test(trimmedEmail)) {
            res.json({ success: false, message: 'Please enter a valid email address' });
            return;
        }

        const existingWithEmail = await User.findOne({
            email: trimmedEmail,
            _id: { $ne: userId },
        });

        if (existingWithEmail) {
            res.json({ success: false, message: 'Email is already in use by another account' });
            return;
        }

        const updatedUser = await User.findByIdAndUpdate(
            userId,
            {
                name: trimmedName,
                email: trimmedEmail,
                phone: trimmedPhone,
            },
            { new: true }
        ).select('-password');

        if (!updatedUser) {
            res.json({ success: false, message: 'User not found' });
            return;
        }

        await createNotification({
            recipientRole: "customer",
            recipientId: updatedUser._id.toString(),
            title: "Account Updated",
            message: "Your profile information was updated successfully.",
            type: "account",
            link: "/account",
        });

        res.json({
            success: true,
            message: 'Account information updated successfully',
            user: updatedUser,
        });
    } catch (error) {
        const message = error instanceof Error ? error.message : 'Something went wrong';
        console.log(message);
        res.json({ success: false, message });
    }
};

// Change User Password : /api/user/password
export const changePassword = async (req: Request, res: Response): Promise<void> => {
    try {
        const { userId, currentPassword, newPassword } = req.body;

        if (!currentPassword || !newPassword) {
            res.json({ success: false, message: 'Current password and new password are required' });
            return;
        }

        if (String(newPassword).length < 6) {
            res.json({ success: false, message: 'New password must be at least 6 characters long' });
            return;
        }

        const user = await User.findById(userId);

        if (!user) {
            res.json({ success: false, message: 'User not found' });
            return;
        }

        const isMatch = await bcrypt.compare(String(currentPassword), user.password);
        if (!isMatch) {
            res.json({ success: false, message: 'Current password is incorrect' });
            return;
        }

        user.password = await bcrypt.hash(String(newPassword), 10);
        await user.save();

        await createNotification({
            recipientRole: "customer",
            recipientId: user._id.toString(),
            title: "Password Changed",
            message: "Your account password was updated successfully.",
            type: "account",
            link: "/account",
        });

        res.json({ success: true, message: 'Password updated successfully' });
    } catch (error) {
        const message = error instanceof Error ? error.message : 'Something went wrong';
        console.log(message);
        res.json({ success: false, message });
    }
};
