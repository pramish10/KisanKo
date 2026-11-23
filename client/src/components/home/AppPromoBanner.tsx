import toast from "react-hot-toast";
import { appPromoBannerData, assets } from "../../assets/assets";

const AppPromoBanner = () => {
    const handleStoreClick = (store: string) => {
        toast.success(`KisanKo mobile app coming soon on ${store}!`);
    };

    return (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
            <div className="rounded-2xl bg-app-green text-white px-8 sm:px-14 py-12 grid grid-cols-1 lg:grid-cols-2 gap-8 items-center">
                {/* Left Text & Buttons */}
                <div>
                    <h2 className="font-serif text-3xl sm:text-4xl leading-tight">
                        {appPromoBannerData.title}
                    </h2>
                    <p className="text-sm text-white/80 leading-relaxed mt-3 max-w-md">
                        Download the KisanKo app for exclusive deals, real-time tracking, and the
                        freshest selection delivered right to your door.
                    </p>

                    <div className="flex flex-wrap items-center gap-3 mt-6">
                        <button
                            type="button"
                            onClick={() => handleStoreClick("App Store")}
                            className="px-5 py-2.5 rounded-lg bg-white text-app-green hover:bg-app-cream text-sm font-semibold transition-colors"
                        >
                            App Store
                        </button>
                        <button
                            type="button"
                            onClick={() => handleStoreClick("Google Play")}
                            className="px-5 py-2.5 rounded-lg bg-white/15 hover:bg-white/25 border border-white/25 text-white text-sm font-semibold transition-colors"
                        >
                            Google Play
                        </button>
                    </div>
                </div>

                {/* Right Delivery Illustration Panel */}
                <div className="bg-white/10 rounded-xl p-6 sm:p-8 flex-center min-h-[180px]">
                    <img
                        src={assets.delivery_truck}
                        alt="Fast grocery delivery"
                        className="max-h-36 w-auto object-contain"
                    />
                </div>
            </div>
        </section>
    );
};

export default AppPromoBanner;
