import { Outlet } from "react-router-dom";
import { LogOutIcon, TruckIcon } from "lucide-react";
import { useState } from "react";
import toast from "react-hot-toast";
import type { DeliveryPartner } from "../../types";
import { dummyDeliveryPartnerData } from "../../assets/assets";
import { useAppContext } from "../../context/AppContext";

export default function DeliveryLayout() {
    const { axios, navigate, setIsDelivery } = useAppContext();
    const [partner] = useState<DeliveryPartner | null>(
        () => (dummyDeliveryPartnerData[0] as DeliveryPartner) ?? null
    );

    const handleLogout = async () => {
        try {
            const { data } = await axios.get("/api/delivery/logout");
            if (data.success) {
                toast.success(data.message);
                setIsDelivery(false);
                navigate("/delivery/login");
            } else {
                toast.error(data.message);
            }
        } catch (error) {
            const message = error instanceof Error ? error.message : "Something went wrong";
            toast.error(message);
        }
    };

    if (!partner) return null;

    return (
        <div className="min-h-screen bg-app-cream">
            {/* Top Bar */}
            <header className="bg-white border-b border-app-border sticky top-0 z-40">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                        <TruckIcon className="size-6 text-app-green" />
                        <span className="text-lg font-semibold text-app-green">KisanKo Delivery</span>
                    </div>
                    <div className="flex items-center gap-3">
                        <span className="text-sm font-medium text-zinc-600">{partner.name}</span>
                        <button onClick={handleLogout} className="p-2 text-zinc-500 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors">
                            <LogOutIcon className="size-4" />
                        </button>
                    </div>
                </div>
            </header>

            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 flex flex-col lg:flex-row gap-6">
                <main className="flex-1 min-w-0">
                    <Outlet />
                </main>
            </div>
        </div>
    );
}
