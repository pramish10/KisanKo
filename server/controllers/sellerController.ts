import { Request, Response } from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import Order from "../models/Order.js";
import Product from "../models/Product.js";
import Seller from "../models/Seller.js";
import { createNotification } from "./notificationController.js";
import { authCookieOptions as cookieOptions, clearOtherAuthCookies } from "../configs/authCookies.js";

import { DEFAULT_STORE_LOCATION, isValidCoord } from "../utils/geo.js";

const cleanEnv = (value?: string): string =>
    (value || "").trim().replace(/^["']|["']$/g, "");

const buildEnvSellerProfile = (email: string) => ({
    _id: "primary-seller",
    name: "Primary Seller",
    shopName: "KisanKo Store",
    email: email.toLowerCase(),
    phone: "",
    location: { ...DEFAULT_STORE_LOCATION },
    isActive: true,
    createdAt: null,
});

// Login Seller : /api/seller/login
export const sellerLogin = async (req: Request, res: Response): Promise<void> => {
    try {
        const { email, password } = req.body;
        const normalizedEmail = typeof email === "string" ? email.trim().toLowerCase() : "";
        const sellerEmail = cleanEnv(process.env.SELLER_EMAIL);
        const sellerPassword = cleanEnv(process.env.SELLER_PASSWORD);

        // First check Seller accounts in MongoDB (also covers primary env seller once updated)
        if (normalizedEmail && typeof password === "string") {
            const seller = await Seller.findOne({ email: normalizedEmail });
            if (seller) {
                if (!seller.isActive) {
                    res.json({
                        success: false,
                        message: "Seller account is deactivated. Contact admin.",
                    });
                    return;
                }
                const isMatch = await bcrypt.compare(password, seller.password);
                if (isMatch) {
                    const token = jwt.sign(
                        { sellerId: seller._id.toString(), email: seller.email },
                        process.env.JWT_SECRET as string,
                        { expiresIn: "7d" }
                    );

                    clearOtherAuthCookies(res, "sellerToken");
                    res.cookie("sellerToken", token, {
                        ...cookieOptions,
                        maxAge: 7 * 24 * 60 * 60 * 1000,
                    });

                    res.json({
                        success: true,
                        message: "Logged In",
                        seller: {
                            _id: seller._id,
                            name: seller.name,
                            shopName: seller.shopName,
                            email: seller.email,
                            phone: seller.phone,
                            location: seller.location || { ...DEFAULT_STORE_LOCATION },
                            isActive: seller.isActive,
                            createdAt: seller.createdAt,
                        },
                    });
                    return;
                }
                res.json({ success: false, message: "Invalid Credentials" });
                return;
            }
        }

        // Fallback to primary env-configured seller credentials
        if (
            sellerEmail &&
            sellerPassword &&
            normalizedEmail &&
            password === sellerPassword &&
            normalizedEmail === sellerEmail.toLowerCase()
        ) {
            const token = jwt.sign(
                { email: sellerEmail.toLowerCase() },
                process.env.JWT_SECRET as string,
                { expiresIn: "7d" }
            );

            clearOtherAuthCookies(res, "sellerToken");
            res.cookie("sellerToken", token, {
                ...cookieOptions,
                maxAge: 7 * 24 * 60 * 60 * 1000,
            });

            res.json({
                success: true,
                message: "Logged In",
                seller: buildEnvSellerProfile(sellerEmail),
            });
            return;
        }

        res.json({ success: false, message: "Invalid Credentials" });
    } catch (error) {
        const message = error instanceof Error ? error.message : "Something went wrong";
        console.log(message);
        res.json({ success: false, message });
    }
};

// Seller isAuth : /api/seller/is-auth
export const isSellerAuth = async (req: Request, res: Response): Promise<void> => {
    try {
        const { sellerId, sellerEmail, isEnvSeller } = req.body;

        if (sellerId) {
            const seller = await Seller.findById(sellerId).select("-password");
            if (!seller) {
                res.json({ success: false, message: "Seller not found" });
                return;
            }
            res.json({ success: true, seller });
            return;
        }

        if (isEnvSeller && sellerEmail) {
            res.json({ success: true, seller: buildEnvSellerProfile(sellerEmail) });
            return;
        }

        res.json({ success: false, message: "Not Authorized" });
    } catch (error) {
        const message = error instanceof Error ? error.message : "Something went wrong";
        console.log(message);
        res.json({ success: false, message });
    }
};

// Update Seller Profile : /api/seller/profile
export const updateSellerProfile = async (req: Request, res: Response): Promise<void> => {
    try {
        const { sellerId, sellerEmail, isEnvSeller, name, shopName, email, phone, location } =
            req.body;

        const trimmedName = typeof name === "string" ? name.trim() : "";
        const trimmedShopName = typeof shopName === "string" ? shopName.trim() : "";
        const trimmedEmail = typeof email === "string" ? email.trim().toLowerCase() : "";
        const trimmedPhone = typeof phone === "string" ? phone.trim() : "";

        const parsedLocation =
            location && typeof location === "object" && isValidCoord(location.lat, location.lng)
                ? {
                      address:
                          typeof location.address === "string" && location.address.trim()
                              ? location.address.trim()
                              : DEFAULT_STORE_LOCATION.address,
                      lat: Number(Number(location.lat).toFixed(5)),
                      lng: Number(Number(location.lng).toFixed(5)),
                  }
                : undefined;

        if (!trimmedName || !trimmedEmail) {
            res.json({ success: false, message: "Name and email are required" });
            return;
        }

        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailRegex.test(trimmedEmail)) {
            res.json({ success: false, message: "Please enter a valid email address" });
            return;
        }

        const existingWithEmail = await Seller.findOne({
            email: trimmedEmail,
            ...(sellerId ? { _id: { $ne: sellerId } } : {}),
        });

        if (existingWithEmail) {
            res.json({
                success: false,
                message: "Email is already in use by another seller account",
            });
            return;
        }

        let updatedSeller;

        if (sellerId) {
            const updateFields: Record<string, unknown> = {
                name: trimmedName,
                shopName: trimmedShopName,
                email: trimmedEmail,
                phone: trimmedPhone,
            };
            if (parsedLocation) {
                updateFields.location = parsedLocation;
            }
            updatedSeller = await Seller.findByIdAndUpdate(
                sellerId,
                updateFields,
                { new: true }
            ).select("-password");

            if (!updatedSeller) {
                res.json({ success: false, message: "Seller not found" });
                return;
            }
        } else if (isEnvSeller) {
            const envPassword = cleanEnv(process.env.SELLER_PASSWORD) || "seller123";
            const hashedPassword = await bcrypt.hash(envPassword, 10);
            const created = await Seller.create({
                name: trimmedName,
                shopName: trimmedShopName,
                email: trimmedEmail,
                phone: trimmedPhone,
                location: parsedLocation || { ...DEFAULT_STORE_LOCATION },
                password: hashedPassword,
                isActive: true,
            });
            updatedSeller = await Seller.findById(created._id).select("-password");
        } else {
            res.json({ success: false, message: "Not Authorized" });
            return;
        }

        if (!updatedSeller) {
            res.json({ success: false, message: "Failed to update seller profile" });
            return;
        }

        // Refresh cookie if email changed or env account was persisted to DB
        if (isEnvSeller || trimmedEmail !== sellerEmail) {
            const token = jwt.sign(
                { sellerId: updatedSeller._id.toString(), email: updatedSeller.email },
                process.env.JWT_SECRET as string,
                { expiresIn: "7d" }
            );
            clearOtherAuthCookies(res, "sellerToken");
            res.cookie("sellerToken", token, {
                ...cookieOptions,
                maxAge: 7 * 24 * 60 * 60 * 1000,
            });
        }

        await createNotification({
            recipientRole: "seller",
            recipientId: updatedSeller._id.toString(),
            title: "Account Updated",
            message: "Your seller profile information was updated successfully.",
            type: "account",
            link: "/seller/account",
        });

        res.json({
            success: true,
            message: "Seller account information updated successfully",
            seller: updatedSeller,
        });
    } catch (error) {
        const message = error instanceof Error ? error.message : "Something went wrong";
        console.log(message);
        res.json({ success: false, message });
    }
};

// Change Seller Password : /api/seller/password
export const changeSellerPassword = async (req: Request, res: Response): Promise<void> => {
    try {
        const { sellerId, sellerEmail, isEnvSeller, currentPassword, newPassword } = req.body;

        if (!currentPassword || !newPassword) {
            res.json({
                success: false,
                message: "Current password and new password are required",
            });
            return;
        }

        if (String(newPassword).length < 6) {
            res.json({
                success: false,
                message: "New password must be at least 6 characters long",
            });
            return;
        }

        let targetSellerId = sellerId ? String(sellerId) : "";

        if (sellerId) {
            const seller = await Seller.findById(sellerId);
            if (!seller) {
                res.json({ success: false, message: "Seller not found" });
                return;
            }
            const isMatch = await bcrypt.compare(String(currentPassword), seller.password);
            if (!isMatch) {
                res.json({ success: false, message: "Current password is incorrect" });
                return;
            }
            seller.password = await bcrypt.hash(String(newPassword), 10);
            await seller.save();
        } else if (isEnvSeller && sellerEmail) {
            const envPassword = cleanEnv(process.env.SELLER_PASSWORD);
            if (String(currentPassword) !== envPassword) {
                res.json({ success: false, message: "Current password is incorrect" });
                return;
            }
            const hashedPassword = await bcrypt.hash(String(newPassword), 10);
            const created = await Seller.create({
                name: "Primary Seller",
                shopName: "KisanKo Store",
                email: String(sellerEmail).toLowerCase(),
                phone: "",
                password: hashedPassword,
                isActive: true,
            });
            targetSellerId = created._id.toString();

            const token = jwt.sign(
                { sellerId: targetSellerId, email: created.email },
                process.env.JWT_SECRET as string,
                { expiresIn: "7d" }
            );
            clearOtherAuthCookies(res, "sellerToken");
            res.cookie("sellerToken", token, {
                ...cookieOptions,
                maxAge: 7 * 24 * 60 * 60 * 1000,
            });
        } else {
            res.json({ success: false, message: "Not Authorized" });
            return;
        }

        if (targetSellerId) {
            await createNotification({
                recipientRole: "seller",
                recipientId: targetSellerId,
                title: "Password Changed",
                message: "Your seller account password was updated successfully.",
                type: "account",
                link: "/seller/account",
            });
        }

        res.json({ success: true, message: "Password updated successfully" });
    } catch (error) {
        const message = error instanceof Error ? error.message : "Something went wrong";
        console.log(message);
        res.json({ success: false, message });
    }
};

// Logout Seller : /api/seller/logout
export const sellerLogout = async (_req: Request, res: Response): Promise<void> => {
    try {
        res.clearCookie("sellerToken", cookieOptions);

        res.json({ success: true, message: "Logged Out" });
    } catch (error) {
        const message = error instanceof Error ? error.message : "Something went wrong";
        console.log(message);
        res.json({ success: false, message });
    }
};

// Seller Dashboard Stats : /api/seller/dashboard
export const sellerDashboard = async (_req: Request, res: Response): Promise<void> => {
    try {
        const validOrderFilter = { $or: [{ paymentType: "COD" }, { isPaid: true }] };

        const [totalOrders, totalProducts, outOfStock, recentOrders] = await Promise.all([
            Order.countDocuments(validOrderFilter),
            Product.countDocuments(),
            Product.countDocuments({ $or: [{ inStock: false }, { stock: { $lte: 0 } }] }),
            Order.find(validOrderFilter)
                .populate("items.product address")
                .populate("userId", "name email phone")
                .populate("deliveryPartner", "name email phone vehicleType location isActive")
                .sort({ createdAt: -1 })
                .limit(5),
        ]);

        res.json({
            success: true,
            stats: {
                totalOrders,
                totalProducts,
                outOfStock,
                recentOrders,
            },
        });
    } catch (error) {
        const message = error instanceof Error ? error.message : "Something went wrong";
        console.log(message);
        res.json({ success: false, message });
    }
};
