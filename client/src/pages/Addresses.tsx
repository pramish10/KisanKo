import { MapPinIcon } from "lucide-react";
import { useAppContext } from "../context/AppContext";

const Addresses = () => {
    const { addresses } = useAppContext();

    return (
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8 animate-fade-in">
            <span className="text-xs font-semibold uppercase tracking-wider text-app-orange">
                Account
            </span>
            <h1 className="text-3xl font-serif text-app-green mt-1 mb-6">Saved Addresses</h1>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {addresses.map((addr) => (
                    <div
                        key={addr._id}
                        className="bg-white rounded-2xl border border-app-border p-5 space-y-2"
                    >
                        <div className="flex items-center justify-between">
                            <span className="inline-flex items-center gap-1.5 font-semibold text-app-green">
                                <MapPinIcon className="size-4 text-app-orange" />
                                {addr.label}
                            </span>
                            {addr.isDefault && (
                                <span className="px-2.5 py-0.5 rounded-full bg-app-green/10 text-app-green text-xs font-semibold">
                                    Default
                                </span>
                            )}
                        </div>
                        <p className="text-sm text-app-text-light">
                            {addr.address}, {addr.city}, {addr.state} {addr.zip}
                        </p>
                    </div>
                ))}
            </div>
        </div>
    );
};

export default Addresses;
