import { useMemo } from "react";
import { ZapIcon } from "lucide-react";
import { useAppContext } from "../context/AppContext";
import ProductCard from "../components/ProductCard";

const FlashDeals = () => {
    const { products } = useAppContext();

    const discountedProducts = useMemo(() => {
        return [...products]
            .filter((p) => p.discount > 0)
            .sort((a, b) => b.discount - a.discount);
    }, [products]);

    return (
        <div className="animate-fade-in">
            {/* Full-Width Dark Green Flash Deals Banner */}
            <section className="bg-app-green text-white py-12 px-4 text-center">
                <div className="max-w-xl mx-auto">
                    <h1 className="text-3xl sm:text-4xl font-bold inline-flex items-center justify-center gap-2.5">
                        <ZapIcon className="size-6 text-app-orange fill-app-orange" />
                        Flash Deals
                        <ZapIcon className="size-6 text-app-orange fill-app-orange" />
                    </h1>
                    <p className="text-sm text-white/80 mt-2.5 max-w-md mx-auto leading-relaxed">
                        Limited-time offers on your favorite organic products. Grab them before
                        they&apos;re gone!
                    </p>
                </div>
            </section>

            {/* 5-Column Deals Grid */}
            <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 pb-16">
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
                    {discountedProducts.map((product) => (
                        <ProductCard key={product._id} product={product} />
                    ))}
                </div>
            </section>
        </div>
    );
};

export default FlashDeals;
