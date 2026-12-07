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

        if (!req.body) {
            req.body = {};
        }

        if (tokenDecode.role === "delivery" && tokenDecode.deliveryId) {
            const partner = await DeliveryPartner.findById(tokenDecode.deliveryId).select(
                "isActive email"
            );
            if (partner && partner.isActive) {
                req.body.deliveryId = partner._id.toString();
                req.body.deliveryEmail = partner.email;
                req.body.isEnvDelivery = false;
                next();
                return;
            }
        }

        if (
            envDeliveryEmail &&
            tokenDecode.role === "delivery" &&
            typeof tokenDecode.email === "string" &&
            tokenDecode.email.toLowerCase() === envDeliveryEmail.toLowerCase()
        ) {
            const dbPartner = await DeliveryPartner.findOne({
                email: envDeliveryEmail.toLowerCase(),
            }).select("isActive email");
            if (dbPartner) {
                if (!dbPartner.isActive) {
                    res.json({ success: false, message: "Delivery account is deactivated" });
                    return;
                }
                req.body.deliveryId = dbPartner._id.toString();
                req.body.deliveryEmail = dbPartner.email;
                req.body.isEnvDelivery = false;
            } else {
                req.body.deliveryEmail = envDeliveryEmail.toLowerCase();
                req.body.isEnvDelivery = true;
            }
            next();
            return;
        }

        res.json({ success: false, message: "Not Authorized" });
    } catch (error) {
        const message = error instanceof Error ? error.message : "Something went wrong";
        res.json({ success: false, message });
    }
};

export default authDelivery;
