import { useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { HomeIcon, SearchIcon } from "lucide-react";
import { useAppContext } from "../context/AppContext";
import ProductCard from "../components/ProductCard";

const SearchResults = () => {
    const [searchParams, setSearchParams] = useSearchParams();
    const { products, categories, setSearchQuery } = useAppContext();

    const queryParam = searchParams.get("q") || "";
    const [prevQueryParam, setPrevQueryParam] = useState(queryParam);
    const [inputValue, setInputValue] = useState(queryParam);

    if (queryParam !== prevQueryParam) {
        setPrevQueryParam(queryParam);
        setInputValue(queryParam);
    }

    const results = useMemo(() => {
        const q = queryParam.trim().toLowerCase();
        if (!q) return products;
        return products.filter(
            (p) =>
                p.name.toLowerCase().includes(q) ||
                p.description.toLowerCase().includes(q) ||
                p.category.toLowerCase().includes(q) ||
                p.unit.toLowerCase().includes(q)
        );
    }, [products, queryParam]);

    const handleSearch = (e: React.FormEvent) => {
        e.preventDefault();
        const trimmed = inputValue.trim();
        setSearchQuery(trimmed);
        setSearchParams(trimmed ? { q: trimmed } : {});
    };

    return (
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 pb-16 animate-fade-in">
            {/* Breadcrumb */}
            <nav className="flex items-center gap-2 text-xs text-app-text-light mb-6">
                <Link to="/" className="hover:text-app-green transition-colors">
                    <HomeIcon className="size-3.5" />
                </Link>
                <span>/</span>
                <span className="font-medium text-app-text">Search Results</span>
            </nav>

            {/* Header & Inline Search */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
                <div>
                    <h1 className="text-2xl font-bold text-app-green">
                        {queryParam ? `Search results for "${queryParam}"` : "All Products"}
                    </h1>
                    <p className="text-xs text-app-text-light mt-1">
                        {results.length} {results.length === 1 ? "product" : "products"} found
                    </p>
                </div>

                <form onSubmit={handleSearch} className="relative w-full sm:w-80">
                    <SearchIcon className="size-4 text-app-text-light absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                        type="text"
                        value={inputValue}
                        onChange={(e) => setInputValue(e.target.value)}
                        placeholder="Search for groceries..."
                        className="w-full pl-10 pr-4 py-2 rounded-lg bg-white border border-app-border text-sm focus:border-app-green"
                    />
                </form>
            </div>

            {/* 5-Column Grid */}
            {results.length > 0 ? (
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
                    {results.map((product) => (
                        <ProductCard key={product._id} product={product} />
                    ))}
                </div>
            ) : (
                <div className="bg-white rounded-xl border border-app-border p-12 text-center">
                    <h3 className="text-lg font-bold text-app-green mb-1">
                        No products matched &ldquo;{queryParam}&rdquo;
                    </h3>
                    <p className="text-sm text-app-text-light mb-5">
                        Try searching another keyword or browse a category below.
                    </p>
                    <div className="flex flex-wrap justify-center gap-2">
                        {categories.slice(0, 6).map((cat) => (
                            <Link
                                key={cat.slug}
                                to={`/products/${cat.slug}`}
                                className="px-4 py-2 rounded-lg bg-app-cream hover:bg-app-green hover:text-white text-xs font-medium text-app-green transition-colors"
                            >
                                {cat.name}
                            </Link>
                        ))}
                    </div>
                </div>
            )}
        </div>
    );
};

export default SearchResults;
