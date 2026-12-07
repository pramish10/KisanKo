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

// Update Address : /api/address/update/:id
export const updateAddress = async (req: Request, res: Response): Promise<void> => {
    try {
        const { id } = req.params;
        const { address, userId } = req.body;

        const existing = await Address.findOne({ _id: id, userId });
        if (!existing) {
            res.json({ success: false, message: 'Address not found' });
            return;
        }

        if (address?.isDefault) {
            await Address.updateMany({ userId, _id: { $ne: id } }, { isDefault: false });
        }

        await Address.findOneAndUpdate(
            { _id: id, userId },
            {
                label: address.label ?? existing.label,
                address: address.address ?? existing.address,
                city: address.city ?? existing.city,
                state: address.state ?? existing.state,
                zip: address.zip ?? existing.zip,
                isDefault: Boolean(address.isDefault),
                lat: address.lat ?? existing.lat,
                lng: address.lng ?? existing.lng,
            },
            { new: true }
        );

        res.json({ success: true, message: 'Address updated successfully' });
    } catch (error) {
        const message = error instanceof Error ? error.message : 'Something went wrong';
        console.log(message);
        res.json({ success: false, message });
    }
};

// Delete Address : /api/address/delete/:id
export const deleteAddress = async (req: Request, res: Response): Promise<void> => {
    try {
        const { id } = req.params;
        const { userId } = req.body;

        const deleted = await Address.findOneAndDelete({ _id: id, userId });
        if (!deleted) {
            res.json({ success: false, message: 'Address not found' });
            return;
        }

        if (deleted.isDefault) {
            const nextAddress = await Address.findOne({ userId });
            if (nextAddress) {
                nextAddress.isDefault = true;
                await nextAddress.save();
            }
        }

        res.json({ success: true, message: 'Address removed successfully' });
    } catch (error) {
        const message = error instanceof Error ? error.message : 'Something went wrong';
        console.log(message);
        res.json({ success: false, message });
    }
};

// Set Default Address : /api/address/default/:id
export const setDefaultAddress = async (req: Request, res: Response): Promise<void> => {
    try {
        const { id } = req.params;
        const { userId } = req.body;

        const existing = await Address.findOne({ _id: id, userId });
        if (!existing) {
            res.json({ success: false, message: 'Address not found' });
            return;
        }

        await Address.updateMany({ userId }, { isDefault: false });
        existing.isDefault = true;
        await existing.save();

        res.json({ success: true, message: 'Default delivery address updated' });
    } catch (error) {
        const message = error instanceof Error ? error.message : 'Something went wrong';
        console.log(message);
        res.json({ success: false, message });
    }
};
