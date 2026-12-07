import express from "express";
import {
    acceptNearbyOrder,
    cancelDeliveryOrder,
    changeDeliveryPassword,
    completeDeliveryOrder,
    deliveryLogin,
    deliveryLogout,
    getDeliveryOrders,
    isDeliveryAuth,
    updateDeliveryLocation,
    updateDeliveryProfile,
} from "../controllers/deliveryController.js";
import authDelivery from "../middlewares/authDelivery.js";

const deliveryRouter = express.Router();

deliveryRouter.post("/login", deliveryLogin);
deliveryRouter.get("/is-auth", authDelivery, isDeliveryAuth);
deliveryRouter.get("/logout", deliveryLogout);
deliveryRouter.put("/profile", authDelivery, updateDeliveryProfile);
deliveryRouter.put("/password", authDelivery, changeDeliveryPassword);
deliveryRouter.put("/location", authDelivery, updateDeliveryLocation);
deliveryRouter.get("/orders", authDelivery, getDeliveryOrders);
deliveryRouter.post("/orders/:orderId/accept", authDelivery, acceptNearbyOrder);
deliveryRouter.post("/orders/:orderId/deliver", authDelivery, completeDeliveryOrder);
deliveryRouter.post("/orders/:orderId/cancel", authDelivery, cancelDeliveryOrder);

export default deliveryRouter;
