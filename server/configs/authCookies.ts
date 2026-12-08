import { Response } from "express";

const isProduction = process.env.NODE_ENV === "production" || Boolean(process.env.VERCEL);

export const authCookieOptions = {
    httpOnly: true,
    secure: isProduction,
    sameSite: (isProduction ? "lax" : "strict") as "lax" | "strict",
    path: "/",
};

export const AUTH_COOKIE_NAMES = ["token", "sellerToken", "deliveryToken", "adminToken"] as const;

export type AuthCookieName = (typeof AUTH_COOKIE_NAMES)[number];

/**
 * Clears all role authentication cookies other than the active one
 * so only a single role session can be active in the browser at a time.
 */
export const clearOtherAuthCookies = (res: Response, activeCookie: AuthCookieName): void => {
    for (const cookieName of AUTH_COOKIE_NAMES) {
        if (cookieName !== activeCookie) {
            res.clearCookie(cookieName, authCookieOptions);
        }
    }
};
