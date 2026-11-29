import { Request, Response } from "express";
import Address from "../models/Address.js";

// Add Address : /api/address/add
export const addAddress = async (req: Request, res: Response): Promise<void> => {
    try {
        const { address, userId } = req.body;

        if (address?.isDefault) {
            await Address.updateMany({ userId }, { isDefault: false });
        }

        await Address.create({ ...address, userId });
        res.json({ success: true, message: 'Address added successfully' });
    } catch (error) {
        const message = error instanceof Error ? error.message : 'Something went wrong';
        console.log(message);
        res.json({ success: false, message });
    }
};

// Get Address : /api/address/get
export const getAddress = async (req: Request, res: Response): Promise<void> => {
    try {
        const { userId } = req.body;
        const addresses = await Address.find({ userId });
        res.json({ success: true, addresses });
    } catch (error) {
        const message = error instanceof Error ? error.message : 'Something went wrong';
        console.log(message);
        res.json({ success: false, message });
    }
};
