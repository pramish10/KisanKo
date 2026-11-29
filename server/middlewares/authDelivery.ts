import { NextFunction, Request, Response } from "express";
import jwt, { JwtPayload } from "jsonwebtoken";

const authDelivery = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    const { deliveryToken } = req.cookies;

    if (!deliveryToken) {
        res.json({ success: false, message: 'Not Authorized' });
        return;
    }

    try {
        const tokenDecode = jwt.verify(deliveryToken, process.env.JWT_SECRET as string) as JwtPayload;
        const deliveryEmail = process.env.DELIVERY_EMAIL?.trim();

        if (deliveryEmail && tokenDecode.email === deliveryEmail && tokenDecode.role === 'delivery') {
            next();
        } else {
            res.json({ success: false, message: 'Not Authorized' });
            return;
        }
    } catch (error) {
        const message = error instanceof Error ? error.message : 'Something went wrong';
        res.json({ success: false, message });
    }
};

export default authDelivery;
