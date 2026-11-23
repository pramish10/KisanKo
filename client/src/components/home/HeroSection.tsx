import { Link } from "react-router-dom";
import { ArrowRightIcon, LeafIcon } from "lucide-react";
import { heroSectionData } from "../../assets/assets";

const HeroSection = () => {
    const scrollToCategories = () => {
        const el = document.getElementById("categories");
        if (el) {
            el.scrollIntoView({ behavior: "smooth" });
        }
    };

    return (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 pb-8">
            {/* Main Hero Banner */}
            <div className="relative rounded-2xl overflow-hidden bg-app-green text-white min-h-[400px] sm:min-h-[450px] flex items-center">
                <img
                    src={heroSectionData.hero_image}
                    alt="Fresh organic groceries"
                    className="absolute inset-0 w-full h-full object-cover opacity-35"
                />
                <div className="absolute inset-0 bg-gradient-to-r from-app-green via-app-green/85 to-app-green/35" />

                <div className="relative z-10 px-8 sm:px-14 py-14 max-w-2xl">
                    <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-white/10 border border-white/15 text-xs font-medium text-white/90 mb-6">
                        <LeafIcon className="size-3.5 text-app-orange" />
                        Farm-Fresh &amp; Organic
                    </span>

                    <h1 className="font-serif text-4xl sm:text-5xl lg:text-[56px] leading-[1.1] tracking-tight">
                        Nourish your home
                        <br />
                        with <span className="text-app-orange">Earth&apos;s finest</span>
                    </h1>

                    <p className="text-sm sm:text-base text-white/80 leading-relaxed mt-5 max-w-lg">
                        {heroSectionData.description}
                    </p>

                    <div className="flex flex-wrap items-center gap-3 mt-8">
                        <Link
                            to="/products"
                            className="inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-app-orange hover:bg-app-orange-dark text-white text-sm font-semibold transition-colors"
                        >
                            Shop Now
                            <ArrowRightIcon className="size-4" />
                        </Link>
                        <button
                            type="button"
                            onClick={scrollToCategories}
                            className="px-6 py-3 rounded-lg bg-white/15 hover:bg-white/25 border border-white/20 text-white text-sm font-medium transition-colors"
                        >
                            Browse Categories
                        </button>
                    </div>
                </div>
            </div>

            {/* Unified 4-Feature Bar */}
            <div className="bg-white rounded-xl border border-app-border mt-6 px-6 py-5 grid grid-cols-2 lg:grid-cols-4 gap-6">
                {heroSectionData.hero_features.map((feature) => {
                    const Icon = feature.icon;
                    return (
                        <div key={feature.title} className="flex items-center gap-3.5">
                            <div className="size-10 rounded-lg bg-app-cream flex-center text-app-green shrink-0">
                                <Icon className="size-5" />
                            </div>
                            <div className="min-w-0">
                                <h3 className="text-sm font-semibold text-app-green truncate">
                                    {feature.title}
                                </h3>
                                <p className="text-xs text-app-text-light truncate">
                                    {feature.desc}
                                </p>
                            </div>
                        </div>
                    );
                })}
            </div>
        </section>
    );
};

export default HeroSection;
