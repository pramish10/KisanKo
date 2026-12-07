import express from "express";
import {
    changeSellerPassword,
    isSellerAuth,
    sellerDashboard,
    sellerLogin,
    sellerLogout,
    updateSellerProfile,
} from "../controllers/sellerController.js";
import authSeller from "../middlewares/authSeller.js";

const sellerRouter = express.Router();

sellerRouter.post("/login", sellerLogin);
sellerRouter.get("/is-auth", authSeller, isSellerAuth);
sellerRouter.get("/logout", sellerLogout);
sellerRouter.get("/dashboard", authSeller, sellerDashboard);
sellerRouter.put("/profile", authSeller, updateSellerProfile);
sellerRouter.put("/password", authSeller, changeSellerPassword);

export default sellerRouter;
