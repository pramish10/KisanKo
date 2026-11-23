import { useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { HomeIcon } from "lucide-react";
import { useAppContext } from "../context/AppContext";
import ProductCard from "../components/ProductCard";

type SortOption = "newest" | "price-asc" | "price-desc" | "rating";

const Products = () => {
    const { category } = useParams<{ category?: string }>();
    const navigate = useNavigate();
    const { products, categories } = useAppContext();

    const [minPrice, setMinPrice] = useState("");
    const [maxPrice, setMaxPrice] = useState("");
    const [sortBy, setSortBy] = useState<SortOption>("newest");

    const activeCategory = category || "all";
    const activeCategoryObj = categories.find((c) => c.slug === activeCategory);

    const filteredProducts = useMemo(() => {
        let list = [...products];

        if (activeCategory !== "all") {
            list = list.filter((p) => p.category === activeCategory);
        }

        const min = minPrice.trim() !== "" ? Number(minPrice) : null;
        const max = maxPrice.trim() !== "" ? Number(maxPrice) : null;

        if (min !== null && !Number.isNaN(min)) {
            list = list.filter((p) => p.price >= min);
        }
        if (max !== null && !Number.isNaN(max)) {
            list = list.filter((p) => p.price <= max);
        }

        switch (sortBy) {
            case "price-asc":
                list.sort((a, b) => a.price - b.price);
                break;
            case "price-desc":
                list.sort((a, b) => b.price - a.price);
                break;
            case "rating":
                list.sort((a, b) => b.rating - a.rating);
                break;
            case "newest":
            default:
                list.sort(
                    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
                );
                break;
        }

        return list;
    }, [products, activeCategory, minPrice, maxPrice, sortBy]);

    const resetFilters = () => {
        setMinPrice("");
        setMaxPrice("");
        setSortBy("newest");
        if (category) navigate("/products");
    };

    return (
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 pb-16 animate-fade-in">
            {/* Breadcrumb */}
            <nav className="flex items-center gap-2 text-xs text-app-text-light mb-6">
                <Link to="/" className="hover:text-app-green transition-colors">
                    <HomeIcon className="size-3.5" />
                </Link>
                <span>/</span>
                <span className="font-medium text-app-text">
                    {activeCategoryObj ? activeCategoryObj.name : "All Products"}
                </span>
            </nav>

            {/* 2-Column Layout: Left Sidebar + Right Product Grid */}
            <div className="grid grid-cols-1 lg:grid-cols-[240px_1fr] gap-8 items-start">
                {/* Left Sidebar */}
                <aside className="bg-white rounded-xl border border-app-border p-5 space-y-6 lg:sticky lg:top-24">
                    {/* Categories */}
                    <div>
                        <h2 className="text-sm font-bold text-app-green mb-3">Categories</h2>
                        <ul className="space-y-1">
                            <li>
                                <button
                                    type="button"
                                    onClick={() => navigate("/products")}
                                    className={`w-full text-left px-3 py-2 rounded-lg text-sm transition-colors ${
                                        activeCategory === "all"
                                            ? "bg-app-green text-white font-medium"
                                            : "text-app-text hover:bg-app-cream"
                                    }`}
                                >
                                    All Categories
                                </button>
                            </li>
                            {categories.map((cat) => (
                                <li key={cat.slug}>
                                    <button
                                        type="button"
                                        onClick={() => navigate(`/products/${cat.slug}`)}
                                        className={`w-full text-left px-3 py-2 rounded-lg text-sm transition-colors ${
                                            activeCategory === cat.slug
                                                ? "bg-app-green text-white font-medium"
                                                : "text-app-text hover:bg-app-cream"
                                        }`}
                                    >
                                        {cat.name}
                                    </button>
                                </li>
                            ))}
                        </ul>
                    </div>

                    {/* Price Range */}
                    <div className="border-t border-app-border pt-5">
                        <h2 className="text-sm font-bold text-app-green mb-3">Price Range</h2>
                        <div className="flex items-center gap-2">
                            <input
                                type="number"
                                min={0}
                                value={minPrice}
                                onChange={(e) => setMinPrice(e.target.value)}
                                placeholder="Min"
                                className="w-full px-3 py-1.5 rounded-lg border border-app-border bg-white text-sm text-app-text placeholder:text-app-text-light focus:border-app-green"
                            />
                            <span className="text-app-text-light text-xs">–</span>
                            <input
                                type="number"
                                min={0}
                                value={maxPrice}
                                onChange={(e) => setMaxPrice(e.target.value)}
                                placeholder="Max"
                                className="w-full px-3 py-1.5 rounded-lg border border-app-border bg-white text-sm text-app-text placeholder:text-app-text-light focus:border-app-green"
                            />
                        </div>
                    </div>
                </aside>

                {/* Right Main Content */}
                <div>
                    {/* Header Row */}
                    <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
                        <div>
                            <h1 className="text-2xl font-bold text-app-green">
                                {activeCategoryObj ? activeCategoryObj.name : "All Products"}
                            </h1>
                            <p className="text-xs text-app-text-light mt-0.5">
                                {filteredProducts.length}{" "}
                                {filteredProducts.length === 1 ? "product" : "products"} found
                            </p>
                        </div>

                        <select
                            value={sortBy}
                            onChange={(e) => setSortBy(e.target.value as SortOption)}
                            className="px-3.5 py-2 rounded-lg bg-white border border-app-border text-sm text-app-text focus:outline-none focus:border-app-green cursor-pointer"
                        >
                            <option value="newest">Newest</option>
                            <option value="price-asc">Price: Low to High</option>
                            <option value="price-desc">Price: High to Low</option>
                            <option value="rating">Top Rated</option>
                        </select>
                    </div>

                    {/* 4-Column Product Grid */}
                    {filteredProducts.length > 0 ? (
                        <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-4 gap-4">
                            {filteredProducts.map((product) => (
                                <ProductCard key={product._id} product={product} />
                            ))}
                        </div>
                    ) : (
                        <div className="bg-white rounded-xl border border-app-border p-12 text-center">
                            <h3 className="text-lg font-bold text-app-green mb-1">
                                No products found
                            </h3>
                            <p className="text-sm text-app-text-light mb-5">
                                Try adjusting your category or price range filters.
                            </p>
                            <button
                                type="button"
                                onClick={resetFilters}
                                className="px-5 py-2 rounded-lg bg-app-green text-white text-sm font-medium hover:bg-app-green-light transition-colors"
                            >
                                Reset Filters
                            </button>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};

export default Products;
