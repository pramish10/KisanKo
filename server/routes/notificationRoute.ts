import express from "express";
import authUser from "../middlewares/authUser.js";
import authSeller from "../middlewares/authSeller.js";
import authDelivery from "../middlewares/authDelivery.js";
import {
    dismissCustomerNotification,
    dismissDeliveryNotification,
    dismissSellerNotification,
    getCustomerNotifications,
    getDeliveryNotifications,
    getSellerNotifications,
    markAllCustomerNotificationsRead,
    markAllDeliveryNotificationsRead,
    markAllSellerNotificationsRead,
    markCustomerNotificationRead,
    markDeliveryNotificationRead,
    markSellerNotificationRead,
} from "../controllers/notificationController.js";

const notificationRouter = express.Router();

// Customer notifications
notificationRouter.get("/customer", authUser, getCustomerNotifications);
notificationRouter.patch("/customer/read-all", authUser, markAllCustomerNotificationsRead);
notificationRouter.patch("/customer/:id/read", authUser, markCustomerNotificationRead);
notificationRouter.delete("/customer/:id", authUser, dismissCustomerNotification);

// Seller notifications
notificationRouter.get("/seller", authSeller, getSellerNotifications);
notificationRouter.patch("/seller/read-all", authSeller, markAllSellerNotificationsRead);
notificationRouter.patch("/seller/:id/read", authSeller, markSellerNotificationRead);
notificationRouter.delete("/seller/:id", authSeller, dismissSellerNotification);

// Delivery notifications
notificationRouter.get("/delivery", authDelivery, getDeliveryNotifications);
notificationRouter.patch("/delivery/read-all", authDelivery, markAllDeliveryNotificationsRead);
notificationRouter.patch("/delivery/:id/read", authDelivery, markDeliveryNotificationRead);
notificationRouter.delete("/delivery/:id", authDelivery, dismissDeliveryNotification);

export default notificationRouter;
