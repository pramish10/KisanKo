import express from "express";
import {
    adminDashboard,
    adminLogin,
    adminLogout,
    changeDeliveryPartnerPasswordByAdmin,
    changeSellerPasswordByAdmin,
    changeUserPasswordByAdmin,
    createDeliveryPartner,
    createSeller,
    deleteDeliveryPartner,
    deleteSeller,
    deleteUser,
    getAllDeliveryPartners,
    getAllLiveLocations,
    getAllOrdersForAdmin,
    getAllSellers,
    getAllUsers,
    getDeliveryPartnerDetails,
    getSellerDetails,
    getUserDetails,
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
adminRouter.get("/locations", authAdmin, getAllLiveLocations);
adminRouter.get("/orders", authAdmin, getAllOrdersForAdmin);

// User management
adminRouter.get("/users", authAdmin, getAllUsers);
adminRouter.get("/users/:id", authAdmin, getUserDetails);
adminRouter.patch("/users/:id/password", authAdmin, changeUserPasswordByAdmin);
adminRouter.patch("/users/:id/toggle-status", authAdmin, toggleUserStatus);
adminRouter.delete("/users/:id", authAdmin, deleteUser);

// Seller management
adminRouter.get("/sellers", authAdmin, getAllSellers);
adminRouter.get("/sellers/:id", authAdmin, getSellerDetails);
adminRouter.post("/sellers", authAdmin, createSeller);
adminRouter.patch("/sellers/:id/password", authAdmin, changeSellerPasswordByAdmin);
adminRouter.patch("/sellers/:id/toggle-status", authAdmin, toggleSellerStatus);
adminRouter.delete("/sellers/:id", authAdmin, deleteSeller);

// Delivery partner management
adminRouter.get("/delivery-partners", authAdmin, getAllDeliveryPartners);
adminRouter.get("/delivery-partners/:id", authAdmin, getDeliveryPartnerDetails);
adminRouter.post("/delivery-partners", authAdmin, createDeliveryPartner);
adminRouter.patch(
    "/delivery-partners/:id/password",
    authAdmin,
    changeDeliveryPartnerPasswordByAdmin
);
adminRouter.patch("/delivery-partners/:id/toggle-status", authAdmin, toggleDeliveryPartnerStatus);
adminRouter.delete("/delivery-partners/:id", authAdmin, deleteDeliveryPartner);

export default adminRouter;
