import { Request, Response } from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import mongoose from "mongoose";
import User from "../models/User.js";
import Seller from "../models/Seller.js";
import DeliveryPartner from "../models/DeliveryPartner.js";
import Address from "../models/Address.js";
import Order from "../models/Order.js";
import Product from "../models/Product.js";
import { createNotification } from "./notificationController.js";
import { DEFAULT_PARTNER_LOCATION, DEFAULT_STORE_LOCATION } from "../utils/geo.js";
import { authCookieOptions as cookieOptions, clearOtherAuthCookies } from "../configs/authCookies.js";

const cleanEnv = (value?: string): string =>
    (value || "").trim().replace(/^["']|["']$/g, "");

// Login Admin : /api/admin/login
export const adminLogin = async (req: Request, res: Response): Promise<void> => {
    try {
        const { email, password } = req.body;
        const adminEmail = cleanEnv(process.env.ADMIN_EMAIL);
        const adminPassword = cleanEnv(process.env.ADMIN_PASSWORD);

        if (
            adminEmail &&
            adminPassword &&
            typeof email === "string" &&
            password === adminPassword &&
            email.trim().toLowerCase() === adminEmail.toLowerCase()
        ) {
            const token = jwt.sign(
                { email: adminEmail, role: "admin" },
                process.env.JWT_SECRET as string,
                { expiresIn: "7d" }
            );

            clearOtherAuthCookies(res, "adminToken");
            res.cookie("adminToken", token, {
                ...cookieOptions,
                maxAge: 7 * 24 * 60 * 60 * 1000,
            });

            res.json({ success: true, message: "Logged In" });
        } else {
            res.json({ success: false, message: "Invalid Credentials" });
        }
    } catch (error) {
        const message = error instanceof Error ? error.message : "Something went wrong";
        console.log(message);
        res.json({ success: false, message });
    }
};

// Admin isAuth : /api/admin/is-auth
export const isAdminAuth = async (_req: Request, res: Response): Promise<void> => {
    try {
        res.json({ success: true, email: cleanEnv(process.env.ADMIN_EMAIL) });
    } catch (error) {
        const message = error instanceof Error ? error.message : "Something went wrong";
        console.log(message);
        res.json({ success: false, message });
    }
};

// Logout Admin : /api/admin/logout
export const adminLogout = async (_req: Request, res: Response): Promise<void> => {
    try {
        res.clearCookie("adminToken", cookieOptions);
        res.json({ success: true, message: "Logged Out" });
    } catch (error) {
        const message = error instanceof Error ? error.message : "Something went wrong";
        console.log(message);
        res.json({ success: false, message });
    }
};

// Admin Dashboard Overview : /api/admin/dashboard
export const adminDashboard = async (_req: Request, res: Response): Promise<void> => {
    try {
        const validOrderFilter = { $or: [{ paymentType: "COD" }, { isPaid: true }] };
        const envSellerEmail = cleanEnv(process.env.SELLER_EMAIL).toLowerCase();
        const envDeliveryEmail = cleanEnv(process.env.DELIVERY_EMAIL).toLowerCase();
        const [envSellerInDb, envDeliveryInDb] = await Promise.all([
            envSellerEmail ? Seller.exists({ email: envSellerEmail }) : Promise.resolve(null),
            envDeliveryEmail
                ? DeliveryPartner.exists({ email: envDeliveryEmail })
                : Promise.resolve(null),
        ]);
        const hasEnvSeller = Boolean(envSellerEmail) && !envSellerInDb;
        const hasEnvDelivery = Boolean(envDeliveryEmail) && !envDeliveryInDb;

        const [
            totalUsers,
            activeUsers,
            dbSellers,
            dbDeliveryPartners,
            totalProducts,
            totalOrders,
            revenueAgg,
            recentOrders,
        ] = await Promise.all([
            User.countDocuments(),
            User.countDocuments({ isActive: { $ne: false } }),
            Seller.countDocuments(),
            DeliveryPartner.countDocuments(),
            Product.countDocuments(),
            Order.countDocuments(),
            Order.aggregate([
                { $match: validOrderFilter },
                { $group: { _id: null, total: { $sum: "$amount" } } },
            ]),
            Order.find({})
                .populate("items.product address")
                .populate("userId", "name email")
                .populate("deliveryPartner", "name email phone vehicleType")
                .sort({ createdAt: -1 })
                .limit(10),
        ]);

        const totalRevenue = revenueAgg[0]?.total ?? 0;

        res.json({
            success: true,
            stats: {
                totalUsers,
                activeUsers,
                totalSellers: dbSellers + (hasEnvSeller ? 1 : 0),
                totalDeliveryPartners: dbDeliveryPartners + (hasEnvDelivery ? 1 : 0),
                totalProducts,
                totalOrders,
                totalRevenue,
                recentOrders,
            },
        });
    } catch (error) {
        const message = error instanceof Error ? error.message : "Something went wrong";
        console.log(message);
        res.json({ success: false, message });
    }
};

// --- ORDERS MANAGEMENT ---

// GET /api/admin/orders
export const getAllOrdersForAdmin = async (_req: Request, res: Response): Promise<void> => {
    try {
        const orders = await Order.find({})
            .populate("items.product address")
            .populate("userId", "name email phone")
            .populate("deliveryPartner", "name email phone vehicleType location isActive")
            .sort({ createdAt: -1 });

        res.json({ success: true, orders });
    } catch (error) {
        const message = error instanceof Error ? error.message : "Something went wrong";
        console.log(message);
        res.json({ success: false, message });
    }
};

// --- USERS MANAGEMENT ---

// GET /api/admin/users
export const getAllUsers = async (_req: Request, res: Response): Promise<void> => {
    try {
        const [users, orderCounts] = await Promise.all([
            User.find().select("-password").sort({ createdAt: -1 }).lean(),
            Order.aggregate([
                { $group: { _id: "$userId", count: { $sum: 1 } } },
            ]),
        ]);

        const orderCountMap = new Map<string, number>();
        for (const entry of orderCounts) {
            if (entry._id) {
                orderCountMap.set(String(entry._id), entry.count);
            }
        }

        const formattedUsers = users.map((u) => ({
            _id: u._id,
            name: u.name,
            email: u.email,
            phone: u.phone || "",
            isActive: u.isActive !== false,
            orderCount: orderCountMap.get(String(u._id)) || 0,
            createdAt: u.createdAt || null,
        }));

        res.json({ success: true, users: formattedUsers });
    } catch (error) {
        const message = error instanceof Error ? error.message : "Something went wrong";
        console.log(message);
        res.json({ success: false, message });
    }
};

// GET /api/admin/users/:id
export const getUserDetails = async (req: Request, res: Response): Promise<void> => {
    try {
        const id = String(req.params.id || "");
        if (!mongoose.Types.ObjectId.isValid(id)) {
            res.json({ success: false, message: "User not found" });
            return;
        }

        const [user, addresses, orderCount] = await Promise.all([
            User.findById(id).select("-password").lean(),
            Address.find({ userId: id }).sort({ isDefault: -1, _id: -1 }).lean(),
            Order.countDocuments({ userId: id }),
        ]);

        if (!user) {
            res.json({ success: false, message: "User not found" });
            return;
        }

        res.json({
            success: true,
            user: {
                _id: user._id,
                name: user.name,
                email: user.email,
                phone: user.phone || "",
                isActive: user.isActive !== false,
                orderCount,
                addresses,
                createdAt: user.createdAt || null,
                updatedAt: user.updatedAt || null,
            },
        });
    } catch (error) {
        const message = error instanceof Error ? error.message : "Something went wrong";
        console.log(message);
        res.json({ success: false, message });
    }
};

// PATCH /api/admin/users/:id/password
export const changeUserPasswordByAdmin = async (req: Request, res: Response): Promise<void> => {
    try {
        const id = String(req.params.id || "");
        const { newPassword } = req.body;

        if (!newPassword || typeof newPassword !== "string") {
            res.json({ success: false, message: "New password is required" });
            return;
        }

        if (newPassword.length < 6) {
            res.json({
                success: false,
                message: "New password must be at least 6 characters long",
            });
            return;
        }

        if (!mongoose.Types.ObjectId.isValid(id)) {
            res.json({ success: false, message: "User not found" });
            return;
        }

        const user = await User.findById(id);
        if (!user) {
            res.json({ success: false, message: "User not found" });
            return;
        }

        user.password = await bcrypt.hash(newPassword, 10);
        await user.save();

        await createNotification({
            recipientRole: "customer",
            recipientId: user._id.toString(),
            title: "Password Changed by Admin",
            message: "An administrator has updated your account password.",
            type: "account",
            link: "/account",
        });

        res.json({ success: true, message: "Customer password updated successfully" });
    } catch (error) {
        const message = error instanceof Error ? error.message : "Something went wrong";
        console.log(message);
        res.json({ success: false, message });
    }
};

// PATCH /api/admin/users/:id/toggle-status
export const toggleUserStatus = async (req: Request, res: Response): Promise<void> => {
    try {
        const { id } = req.params;
        const user = await User.findById(id);

        if (!user) {
            res.json({ success: false, message: "User not found" });
            return;
        }

        user.isActive = user.isActive === false ? true : false;
        await user.save();

        res.json({
            success: true,
            message: user.isActive ? "User activated" : "User deactivated",
            isActive: user.isActive,
        });
    } catch (error) {
        const message = error instanceof Error ? error.message : "Something went wrong";
        console.log(message);
        res.json({ success: false, message });
    }
};

// DELETE /api/admin/users/:id
export const deleteUser = async (req: Request, res: Response): Promise<void> => {
    try {
        const { id } = req.params;
        const deleted = await User.findByIdAndDelete(id);

        if (!deleted) {
            res.json({ success: false, message: "User not found" });
            return;
        }

        res.json({ success: true, message: "User deleted" });
    } catch (error) {
        const message = error instanceof Error ? error.message : "Something went wrong";
        console.log(message);
        res.json({ success: false, message });
    }
};

// --- SELLERS MANAGEMENT ---

// GET /api/admin/sellers
export const getAllSellers = async (_req: Request, res: Response): Promise<void> => {
    try {
        const sellers = await Seller.find().select("-password").sort({ createdAt: -1 }).lean();
        const envSellerEmail = cleanEnv(process.env.SELLER_EMAIL);
        const envSellerInDb = envSellerEmail
            ? sellers.some((s) => s.email.toLowerCase() === envSellerEmail.toLowerCase())
            : false;

        res.json({
            success: true,
            defaultSellerEmail: envSellerEmail && !envSellerInDb ? envSellerEmail : null,
            sellers,
        });
    } catch (error) {
        const message = error instanceof Error ? error.message : "Something went wrong";
        console.log(message);
        res.json({ success: false, message });
    }
};

// POST /api/admin/sellers
export const createSeller = async (req: Request, res: Response): Promise<void> => {
    try {
        const { name, shopName, email, phone, password } = req.body;

        if (!name || !email || !password) {
            res.json({ success: false, message: "Name, email, and password are required" });
            return;
        }

        if (typeof password !== "string" || password.length < 6) {
            res.json({ success: false, message: "Password must be at least 6 characters" });
            return;
        }

        const normalizedEmail = String(email).trim().toLowerCase();
        const envSellerEmail = cleanEnv(process.env.SELLER_EMAIL).toLowerCase();

        if (envSellerEmail && normalizedEmail === envSellerEmail) {
            res.json({ success: false, message: "Email is already used by the primary seller account" });
            return;
        }

        const existing = await Seller.findOne({ email: normalizedEmail });
        if (existing) {
            res.json({ success: false, message: "Seller with this email already exists" });
            return;
        }

        const hashedPassword = await bcrypt.hash(password, 10);
        const seller = await Seller.create({
            name: String(name).trim(),
            shopName: shopName ? String(shopName).trim() : "",
            email: normalizedEmail,
            phone: phone ? String(phone).trim() : "",
            password: hashedPassword,
            isActive: true,
        });

        res.json({
            success: true,
            message: "Seller created successfully",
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
    } catch (error) {
        const message = error instanceof Error ? error.message : "Something went wrong";
        console.log(message);
        res.json({ success: false, message });
    }
};

// GET /api/admin/sellers/:id
export const getSellerDetails = async (req: Request, res: Response): Promise<void> => {
    try {
        const id = String(req.params.id || "");
        const envSellerEmail = cleanEnv(process.env.SELLER_EMAIL).toLowerCase();

        if (id === "primary-seller") {
            if (!envSellerEmail) {
                res.json({ success: false, message: "Primary seller is not configured" });
                return;
            }

            const existing = await Seller.findOne({ email: envSellerEmail })
                .select("-password")
                .lean();

            if (existing) {
                res.json({
                    success: true,
                    seller: {
                        ...existing,
                        location: existing.location || { ...DEFAULT_STORE_LOCATION },
                        isEnvAccount: false,
                    },
                });
                return;
            }

            res.json({
                success: true,
                seller: {
                    _id: "primary-seller",
                    name: "Primary Seller",
                    shopName: "KisanKo Store",
                    email: envSellerEmail,
                    phone: "",
                    location: { ...DEFAULT_STORE_LOCATION },
                    isActive: true,
                    isEnvAccount: true,
                    createdAt: null,
                    updatedAt: null,
                },
            });
            return;
        }

        if (!mongoose.Types.ObjectId.isValid(id)) {
            res.json({ success: false, message: "Seller not found" });
            return;
        }

        const seller = await Seller.findById(id).select("-password").lean();
        if (!seller) {
            res.json({ success: false, message: "Seller not found" });
            return;
        }

        res.json({
            success: true,
            seller: {
                ...seller,
                location: seller.location || { ...DEFAULT_STORE_LOCATION },
                isEnvAccount: false,
            },
        });
    } catch (error) {
        const message = error instanceof Error ? error.message : "Something went wrong";
        console.log(message);
        res.json({ success: false, message });
    }
};

// PATCH /api/admin/sellers/:id/password
export const changeSellerPasswordByAdmin = async (req: Request, res: Response): Promise<void> => {
    try {
        const id = String(req.params.id || "");
        const { newPassword } = req.body;

        if (!newPassword || typeof newPassword !== "string") {
            res.json({ success: false, message: "New password is required" });
            return;
        }

        if (newPassword.length < 6) {
            res.json({
                success: false,
                message: "New password must be at least 6 characters long",
            });
            return;
        }

        const hashedPassword = await bcrypt.hash(newPassword, 10);

        if (id === "primary-seller") {
            const envSellerEmail = cleanEnv(process.env.SELLER_EMAIL).toLowerCase();
            if (!envSellerEmail) {
                res.json({ success: false, message: "Primary seller is not configured" });
                return;
            }

            let seller = await Seller.findOne({ email: envSellerEmail });
            if (seller) {
                seller.password = hashedPassword;
                await seller.save();
            } else {
                seller = await Seller.create({
                    name: "Primary Seller",
                    shopName: "KisanKo Store",
                    email: envSellerEmail,
                    phone: "",
                    location: { ...DEFAULT_STORE_LOCATION },
                    password: hashedPassword,
                    isActive: true,
                });
            }

            await createNotification({
                recipientRole: "seller",
                recipientId: seller._id.toString(),
                title: "Password Changed by Admin",
                message: "An administrator has updated your seller account password.",
                type: "account",
                link: "/seller/account",
            });

            const safeSeller = await Seller.findById(seller._id).select("-password").lean();
            res.json({
                success: true,
                message: "Seller password updated successfully",
                seller: safeSeller,
            });
            return;
        }

        if (!mongoose.Types.ObjectId.isValid(id)) {
            res.json({ success: false, message: "Seller not found" });
            return;
        }

        const seller = await Seller.findById(id);
        if (!seller) {
            res.json({ success: false, message: "Seller not found" });
            return;
        }

        seller.password = hashedPassword;
        await seller.save();

        await createNotification({
            recipientRole: "seller",
            recipientId: seller._id.toString(),
            title: "Password Changed by Admin",
            message: "An administrator has updated your seller account password.",
            type: "account",
            link: "/seller/account",
        });

        res.json({ success: true, message: "Seller password updated successfully" });
    } catch (error) {
        const message = error instanceof Error ? error.message : "Something went wrong";
        console.log(message);
        res.json({ success: false, message });
    }
};

// PATCH /api/admin/sellers/:id/toggle-status
export const toggleSellerStatus = async (req: Request, res: Response): Promise<void> => {
    try {
        const { id } = req.params;
        const seller = await Seller.findById(id);

        if (!seller) {
            res.json({ success: false, message: "Seller not found" });
            return;
        }

        seller.isActive = !seller.isActive;
        await seller.save();

        res.json({
            success: true,
            message: seller.isActive ? "Seller activated" : "Seller deactivated",
            isActive: seller.isActive,
        });
    } catch (error) {
        const message = error instanceof Error ? error.message : "Something went wrong";
        console.log(message);
        res.json({ success: false, message });
    }
};

// DELETE /api/admin/sellers/:id
export const deleteSeller = async (req: Request, res: Response): Promise<void> => {
    try {
        const { id } = req.params;
        const deleted = await Seller.findByIdAndDelete(id);

        if (!deleted) {
            res.json({ success: false, message: "Seller not found" });
            return;
        }

        res.json({ success: true, message: "Seller deleted" });
    } catch (error) {
        const message = error instanceof Error ? error.message : "Something went wrong";
        console.log(message);
        res.json({ success: false, message });
    }
};

// --- DELIVERY PARTNERS MANAGEMENT ---

// GET /api/admin/delivery-partners
export const getAllDeliveryPartners = async (_req: Request, res: Response): Promise<void> => {
    try {
        const partners = await DeliveryPartner.find()
            .select("-password")
            .sort({ createdAt: -1 })
            .lean();
        const envDeliveryEmail = cleanEnv(process.env.DELIVERY_EMAIL);
        const envDeliveryInDb = envDeliveryEmail
            ? partners.some((p) => p.email.toLowerCase() === envDeliveryEmail.toLowerCase())
            : false;

        res.json({
            success: true,
            defaultDeliveryEmail: envDeliveryEmail && !envDeliveryInDb ? envDeliveryEmail : null,
            partners,
        });
    } catch (error) {
        const message = error instanceof Error ? error.message : "Something went wrong";
        console.log(message);
        res.json({ success: false, message });
    }
};

// POST /api/admin/delivery-partners
export const createDeliveryPartner = async (req: Request, res: Response): Promise<void> => {
    try {
        const { name, email, phone, password, vehicleType } = req.body;

        if (!name || !email || !password) {
            res.json({ success: false, message: "Name, email, and password are required" });
            return;
        }

        if (typeof password !== "string" || password.length < 6) {
            res.json({ success: false, message: "Password must be at least 6 characters" });
            return;
        }

        const normalizedEmail = String(email).trim().toLowerCase();
        const envDeliveryEmail = cleanEnv(process.env.DELIVERY_EMAIL).toLowerCase();

        if (envDeliveryEmail && normalizedEmail === envDeliveryEmail) {
            res.json({
                success: false,
                message: "Email is already used by the primary delivery partner account",
            });
            return;
        }

        const existing = await DeliveryPartner.findOne({ email: normalizedEmail });
        if (existing) {
            res.json({ success: false, message: "Delivery partner with this email already exists" });
            return;
        }

        const validVehicle = ["bike", "scooter", "car"].includes(vehicleType) ? vehicleType : "bike";
        const hashedPassword = await bcrypt.hash(password, 10);

        const partner = await DeliveryPartner.create({
            name: String(name).trim(),
            email: normalizedEmail,
            phone: phone ? String(phone).trim() : "",
            password: hashedPassword,
            vehicleType: validVehicle,
            isActive: true,
        });

        res.json({
            success: true,
            message: "Delivery partner created successfully",
            partner: {
                _id: partner._id,
                name: partner.name,
                email: partner.email,
                phone: partner.phone,
                vehicleType: partner.vehicleType,
                location: partner.location || { ...DEFAULT_PARTNER_LOCATION, updatedAt: null },
                isActive: partner.isActive,
                createdAt: partner.createdAt,
            },
        });
    } catch (error) {
        const message = error instanceof Error ? error.message : "Something went wrong";
        console.log(message);
        res.json({ success: false, message });
    }
};

// GET /api/admin/delivery-partners/:id
export const getDeliveryPartnerDetails = async (req: Request, res: Response): Promise<void> => {
    try {
        const id = String(req.params.id || "");
        const envDeliveryEmail = cleanEnv(process.env.DELIVERY_EMAIL).toLowerCase();

        if (id === "primary-delivery") {
            if (!envDeliveryEmail) {
                res.json({ success: false, message: "Primary delivery partner is not configured" });
                return;
            }

            const existing = await DeliveryPartner.findOne({ email: envDeliveryEmail })
                .select("-password")
                .lean();

            if (existing) {
                const deliveryCount = await Order.countDocuments({ deliveryPartner: existing._id });
                res.json({
                    success: true,
                    partner: {
                        ...existing,
                        location: existing.location || { ...DEFAULT_PARTNER_LOCATION, updatedAt: null },
                        deliveryCount,
                        isEnvAccount: false,
                    },
                });
                return;
            }

            res.json({
                success: true,
                partner: {
                    _id: "primary-delivery",
                    name: "Primary Delivery Partner",
                    email: envDeliveryEmail,
                    phone: "",
                    vehicleType: "bike",
                    location: { ...DEFAULT_PARTNER_LOCATION, updatedAt: null },
                    isActive: true,
                    deliveryCount: 0,
                    isEnvAccount: true,
                    createdAt: null,
                    updatedAt: null,
                },
            });
            return;
        }

        if (!mongoose.Types.ObjectId.isValid(id)) {
            res.json({ success: false, message: "Delivery partner not found" });
            return;
        }

        const [partner, deliveryCount] = await Promise.all([
            DeliveryPartner.findById(id).select("-password").lean(),
            Order.countDocuments({ deliveryPartner: id }),
        ]);

        if (!partner) {
            res.json({ success: false, message: "Delivery partner not found" });
            return;
        }

        res.json({
            success: true,
            partner: {
                ...partner,
                location: partner.location || { ...DEFAULT_PARTNER_LOCATION, updatedAt: null },
                deliveryCount,
                isEnvAccount: false,
            },
        });
    } catch (error) {
        const message = error instanceof Error ? error.message : "Something went wrong";
        console.log(message);
        res.json({ success: false, message });
    }
};

// PATCH /api/admin/delivery-partners/:id/password
export const changeDeliveryPartnerPasswordByAdmin = async (
    req: Request,
    res: Response
): Promise<void> => {
    try {
        const id = String(req.params.id || "");
        const { newPassword } = req.body;

        if (!newPassword || typeof newPassword !== "string") {
            res.json({ success: false, message: "New password is required" });
            return;
        }

        if (newPassword.length < 6) {
            res.json({
                success: false,
                message: "New password must be at least 6 characters long",
            });
            return;
        }

        const hashedPassword = await bcrypt.hash(newPassword, 10);

        if (id === "primary-delivery") {
            const envDeliveryEmail = cleanEnv(process.env.DELIVERY_EMAIL).toLowerCase();
            if (!envDeliveryEmail) {
                res.json({ success: false, message: "Primary delivery partner is not configured" });
                return;
            }

            let partner = await DeliveryPartner.findOne({ email: envDeliveryEmail });
            if (partner) {
                partner.password = hashedPassword;
                await partner.save();
            } else {
                partner = await DeliveryPartner.create({
                    name: "Primary Delivery Partner",
                    email: envDeliveryEmail,
                    phone: "",
                    vehicleType: "bike",
                    location: { ...DEFAULT_PARTNER_LOCATION, updatedAt: null },
                    password: hashedPassword,
                    isActive: true,
                });
            }

            await createNotification({
                recipientRole: "delivery",
                recipientId: partner._id.toString(),
                title: "Password Changed by Admin",
                message: "An administrator has updated your delivery partner password.",
                type: "account",
                link: "/delivery/account",
            });

            const safePartner = await DeliveryPartner.findById(partner._id)
                .select("-password")
                .lean();
            res.json({
                success: true,
                message: "Delivery partner password updated successfully",
                partner: safePartner,
            });
            return;
        }

        if (!mongoose.Types.ObjectId.isValid(id)) {
            res.json({ success: false, message: "Delivery partner not found" });
            return;
        }

        const partner = await DeliveryPartner.findById(id);
        if (!partner) {
            res.json({ success: false, message: "Delivery partner not found" });
            return;
        }

        partner.password = hashedPassword;
        await partner.save();

        await createNotification({
            recipientRole: "delivery",
            recipientId: partner._id.toString(),
            title: "Password Changed by Admin",
            message: "An administrator has updated your delivery partner password.",
            type: "account",
            link: "/delivery/account",
        });

        res.json({ success: true, message: "Delivery partner password updated successfully" });
    } catch (error) {
        const message = error instanceof Error ? error.message : "Something went wrong";
        console.log(message);
        res.json({ success: false, message });
    }
};

// PATCH /api/admin/delivery-partners/:id/toggle-status
export const toggleDeliveryPartnerStatus = async (req: Request, res: Response): Promise<void> => {
    try {
        const { id } = req.params;
        const partner = await DeliveryPartner.findById(id);

        if (!partner) {
            res.json({ success: false, message: "Delivery partner not found" });
            return;
        }

        partner.isActive = !partner.isActive;
        await partner.save();

        res.json({
            success: true,
            message: partner.isActive ? "Delivery partner activated" : "Delivery partner deactivated",
            isActive: partner.isActive,
        });
    } catch (error) {
        const message = error instanceof Error ? error.message : "Something went wrong";
        console.log(message);
        res.json({ success: false, message });
    }
};

// DELETE /api/admin/delivery-partners/:id
export const deleteDeliveryPartner = async (req: Request, res: Response): Promise<void> => {
    try {
        const { id } = req.params;
        const deleted = await DeliveryPartner.findByIdAndDelete(id);

        if (!deleted) {
            res.json({ success: false, message: "Delivery partner not found" });
            return;
        }

        res.json({ success: true, message: "Delivery partner deleted" });
    } catch (error) {
        const message = error instanceof Error ? error.message : "Something went wrong";
        console.log(message);
        res.json({ success: false, message });
    }
};
