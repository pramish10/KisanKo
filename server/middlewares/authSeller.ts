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

        if (
            envSellerEmail &&
            typeof tokenDecode.email === "string" &&
            tokenDecode.email.toLowerCase() === envSellerEmail.toLowerCase()
        ) {
            next();
            return;
        }

        if (tokenDecode.sellerId) {
            const seller = await Seller.findById(tokenDecode.sellerId).select("isActive");
            if (seller && seller.isActive) {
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

export default authSeller;
