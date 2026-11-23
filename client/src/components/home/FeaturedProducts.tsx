import { Link } from "react-router-dom";
import { ArrowRightIcon } from "lucide-react";
import { useAppContext } from "../../context/AppContext";
import ProductCard from "../ProductCard";

const FeaturedProducts = () => {
    const { products } = useAppContext();
    const popularProducts = products.slice(0, 10);

    return (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
            <div className="flex items-end justify-between gap-4">
                <div>
                    <h2 className="text-2xl font-bold text-app-green">Popular Products</h2>
                    <p className="text-sm text-app-text-light mt-1">
                        Top-rated products this season
                    </p>
                </div>
                <Link
                    to="/products"
                    className="inline-flex items-center gap-1 text-sm font-medium text-app-green hover:text-app-orange transition-colors"
                >
                    View All
                    <ArrowRightIcon className="size-4" />
                </Link>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4 mt-6">
                {popularProducts.map((product) => (
                    <ProductCard key={product._id} product={product} />
                ))}
            </div>
        </section>
    );
};

export default FeaturedProducts;
