import express from "express";
import {
    adminDashboard,
    adminLogin,
    adminLogout,
    createDeliveryPartner,
    createSeller,
    deleteDeliveryPartner,
    deleteSeller,
    deleteUser,
    getAllDeliveryPartners,
    getAllSellers,
    getAllUsers,
    isAdminAuth,
    toggleDeliveryPartnerStatus,
    toggleSellerStatus,
    toggleUserStatus,
} from "../controllers/adminController.js";
import authAdmin from "../middlewares/authAdmin.js";

const adminRouter = express.Router();

adminRouter.post("/login", adminLogin);
adminRouter.get("/is-auth", authAdmin, isAdminAuth);
adminRouter.get("/logout", adminLogout);
adminRouter.get("/dashboard", authAdmin, adminDashboard);

// User management
adminRouter.get("/users", authAdmin, getAllUsers);
adminRouter.patch("/users/:id/toggle-status", authAdmin, toggleUserStatus);
adminRouter.delete("/users/:id", authAdmin, deleteUser);

// Seller management
adminRouter.get("/sellers", authAdmin, getAllSellers);
adminRouter.post("/sellers", authAdmin, createSeller);
adminRouter.patch("/sellers/:id/toggle-status", authAdmin, toggleSellerStatus);
adminRouter.delete("/sellers/:id", authAdmin, deleteSeller);

// Delivery partner management
adminRouter.get("/delivery-partners", authAdmin, getAllDeliveryPartners);
adminRouter.post("/delivery-partners", authAdmin, createDeliveryPartner);
adminRouter.patch("/delivery-partners/:id/toggle-status", authAdmin, toggleDeliveryPartnerStatus);
adminRouter.delete("/delivery-partners/:id", authAdmin, deleteDeliveryPartner);

export default adminRouter;
