import { NextFunction, Request, Response } from "express";
import jwt, { JwtPayload } from "jsonwebtoken";
import Seller from "../models/Seller.js";

const cleanEnv = (value?: string): string =>
    (value || "").trim().replace(/^["']|["']$/g, "");

const authSeller = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    const { sellerToken } = req.cookies;

    if (!sellerToken) {
        res.json({ success: false, message: "Not Authorized" });
        return;
    }

    try {
        const tokenDecode = jwt.verify(sellerToken, process.env.JWT_SECRET as string) as JwtPayload;
        const envSellerEmail = cleanEnv(process.env.SELLER_EMAIL);

        if (!req.body) {
            req.body = {};
        }

        if (tokenDecode.sellerId) {
            const seller = await Seller.findById(tokenDecode.sellerId).select("isActive email");
            if (seller && seller.isActive) {
                req.body.sellerId = seller._id.toString();
                req.body.sellerEmail = seller.email;
                req.body.isEnvSeller = false;
                next();
                return;
            }
        }

        if (
            envSellerEmail &&
            typeof tokenDecode.email === "string" &&
            tokenDecode.email.toLowerCase() === envSellerEmail.toLowerCase()
        ) {
            const dbSeller = await Seller.findOne({ email: envSellerEmail.toLowerCase() }).select(
                "isActive email"
            );
            if (dbSeller) {
                if (!dbSeller.isActive) {
                    res.json({ success: false, message: "Seller account is deactivated" });
                    return;
                }
                req.body.sellerId = dbSeller._id.toString();
                req.body.sellerEmail = dbSeller.email;
                req.body.isEnvSeller = false;
            } else {
                req.body.sellerEmail = envSellerEmail.toLowerCase();
                req.body.isEnvSeller = true;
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

export default authSeller;
