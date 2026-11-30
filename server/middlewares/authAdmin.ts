import { NextFunction, Request, Response } from "express";
import jwt, { JwtPayload } from "jsonwebtoken";

const cleanEnv = (value?: string): string =>
    (value || "").trim().replace(/^["']|["']$/g, "");

const authAdmin = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    const { adminToken } = req.cookies;

    if (!adminToken) {
        res.json({ success: false, message: "Not Authorized" });
        return;
    }

    try {
        const tokenDecode = jwt.verify(adminToken, process.env.JWT_SECRET as string) as JwtPayload;
        const adminEmail = cleanEnv(process.env.ADMIN_EMAIL);

        if (
            adminEmail &&
            tokenDecode.role === "admin" &&
            typeof tokenDecode.email === "string" &&
            tokenDecode.email.toLowerCase() === adminEmail.toLowerCase()
        ) {
            next();
        } else {
            res.json({ success: false, message: "Not Authorized" });
            return;
        }
    } catch (error) {
        const message = error instanceof Error ? error.message : "Something went wrong";
        res.json({ success: false, message });
    }
};

export default authAdmin;
