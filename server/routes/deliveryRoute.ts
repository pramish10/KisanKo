import express from "express";
import { deliveryLogin, deliveryLogout, isDeliveryAuth } from "../controllers/deliveryController.js";
import authDelivery from "../middlewares/authDelivery.js";

const deliveryRouter = express.Router();

deliveryRouter.post('/login', deliveryLogin);
deliveryRouter.get('/is-auth', authDelivery, isDeliveryAuth);
deliveryRouter.get('/logout', deliveryLogout);

export default deliveryRouter;
