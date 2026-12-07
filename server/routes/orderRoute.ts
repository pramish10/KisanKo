import express from "express";
import authUser from "../middlewares/authUser.js";
import authSeller from "../middlewares/authSeller.js";
import {
    cancelOrder,
    getAllOrders,
    getNearestDeliveryPartners,
    getUserOrders,
    placeOrderCOD,
    placeOrderStripe,
    updateOrderStatus,
} from "../controllers/orderController.js";

const orderRouter = express.Router();

orderRouter.post('/cod', authUser, placeOrderCOD);
orderRouter.get('/user', authUser, getUserOrders);
orderRouter.get('/seller', authSeller, getAllOrders);
orderRouter.get('/delivery-partners', authSeller, getNearestDeliveryPartners);
orderRouter.post('/stripe', authUser, placeOrderStripe);
orderRouter.post('/cancel', authUser, cancelOrder);
orderRouter.put('/status', authSeller, updateOrderStatus);

export default orderRouter;
