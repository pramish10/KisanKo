import { Request, Response } from "express";
import User from "../models/User.js";

// Update User CartData : /api/cart/update
export const updateCart = async (req: Request, res: Response): Promise<void> => {
    try {
        const { userId, cartItems } = req.body;
        await User.findByIdAndUpdate(userId, { cartItems });
        res.json({ success: true, message: 'Cart Updated' });
    } catch (error) {
        const message = error instanceof Error ? error.message : 'Something went wrong';
        console.log(message);
        res.json({ success: false, message });
    }
};
