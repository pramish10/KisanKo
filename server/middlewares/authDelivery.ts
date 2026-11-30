import { NextFunction, Request, Response } from "express";
import jwt, { JwtPayload } from "jsonwebtoken";
import DeliveryPartner from "../models/DeliveryPartner.js";

const cleanEnv = (value?: string): string =>
    (value || "").trim().replace(/^["']|["']$/g, "");

const authDelivery = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    const { deliveryToken } = req.cookies;

    if (!deliveryToken) {
        res.json({ success: false, message: "Not Authorized" });
        return;
    }

    try {
        const tokenDecode = jwt.verify(deliveryToken, process.env.JWT_SECRET as string) as JwtPayload;
        const envDeliveryEmail = cleanEnv(process.env.DELIVERY_EMAIL);

        if (
            envDeliveryEmail &&
            tokenDecode.role === "delivery" &&
            typeof tokenDecode.email === "string" &&
            tokenDecode.email.toLowerCase() === envDeliveryEmail.toLowerCase()
        ) {
            next();
            return;
        }

        if (tokenDecode.role === "delivery" && tokenDecode.deliveryId) {
            const partner = await DeliveryPartner.findById(tokenDecode.deliveryId).select("isActive");
            if (partner && partner.isActive) {
                next();
                return;
            }
        }

        res.json({ success: false, message: "Not Authorized" });
    } catch (error) {
        const message = error instanceof Error ? error.message : "Something went wrong";
        res.json({ success: false, message });
    }
};

export default authDelivery;
