import { useEffect } from "react";
import { useLocation } from "react-router-dom";
import { useAppContext } from "../context/AppContext";

export default function Loading() {
    const { navigate } = useAppContext();
    const { search } = useLocation();
    const query = new URLSearchParams(search);
    const nextUrl = query.get("next");

    useEffect(() => {
        if (!nextUrl) return;
        const timer = setTimeout(() => {
            navigate(`/${nextUrl}`);
        }, 5000);
        return () => clearTimeout(timer);
    }, [nextUrl, navigate]);

    return (
        <div
            className={`flex items-center justify-center ${
                nextUrl ? "h-screen" : "py-20"
            }`}
        >
            <div
                className={`${
                    nextUrl ? "size-20" : "size-10"
                } rounded-full border-4 border-app-border border-t-app-green animate-spin`}
            />
        </div>
    );
}
