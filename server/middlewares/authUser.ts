import { NextFunction, Request, Response } from "express";
import jwt, { JwtPayload } from "jsonwebtoken";

const authUser = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    const { token } = req.cookies;

    if (!token) {
        res.json({ success: false, message: 'Not Authorized' });
        return;
    }

    try {
        const tokenDecode = jwt.verify(token, process.env.JWT_SECRET as string) as JwtPayload;

        if (tokenDecode.id) {
            if (!req.body) {
                req.body = {};
            }
            req.body.userId = tokenDecode.id;
        } else {
            res.json({ success: false, message: 'Not Authorized' });
            return;
        }

        next();
    } catch (error) {
        const message = error instanceof Error ? error.message : 'Something went wrong';
        res.json({ success: false, message });
    }
};

export default authUser;
