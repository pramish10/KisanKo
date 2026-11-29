import { NextFunction, Request, Response } from "express";
import jwt, { JwtPayload } from "jsonwebtoken";

const authSeller = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    const { sellerToken } = req.cookies;

    if (!sellerToken) {
        res.json({ success: false, message: 'Not Authorized' });
        return;
    }

    try {
        const tokenDecode = jwt.verify(sellerToken, process.env.JWT_SECRET as string) as JwtPayload;

        if (tokenDecode.email === process.env.SELLER_EMAIL?.trim()) {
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

export default authSeller;
