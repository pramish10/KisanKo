import { Link } from "react-router-dom";
import { useAppContext } from "../../context/AppContext";

const CategoriesSection = () => {
    const { categories } = useAppContext();

    return (
        <section id="categories" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
            <div>
                <h2 className="text-2xl font-bold text-app-green">Browse Categories</h2>
                <p className="text-sm text-app-text-light mt-1">
                    Find exactly what you need
                </p>
            </div>

            <div className="flex items-center gap-4 overflow-x-auto no-scrollbar pb-2 mt-6">
                {categories.map((category) => (
                    <Link
                        key={category.slug}
                        to={`/products/${category.slug}`}
                        className="group w-30 sm:w-32 shrink-0 bg-white rounded-xl border border-app-border/80 hover:border-app-green/40 hover:shadow-sm p-3 text-center transition-all"
                    >
                        <div className="aspect-square rounded-lg bg-app-cream p-2.5 flex-center mb-2.5">
                            <img
                                src={category.image}
                                alt={category.name}
                                loading="lazy"
                                className="max-h-full max-w-full object-contain group-hover:scale-105 transition-transform"
                            />
                        </div>
                        <span className="text-xs font-medium text-app-text group-hover:text-app-green line-clamp-1">
                            {category.name}
                        </span>
                    </Link>
                ))}
            </div>
        </section>
    );
};

export default CategoriesSection;
