import { useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { HomeIcon, SearchIcon, XIcon } from "lucide-react";
import { useAppContext } from "../context/AppContext";
import ProductCard from "../components/ProductCard";

type SortOption = "relevance" | "price-asc" | "price-desc" | "rating";

const POPULAR_SEARCHES = ["Tomato", "Milk", "Bread", "Rice", "Apple", "Eggs", "Spinach"];

const SearchResults = () => {
    const [searchParams, setSearchParams] = useSearchParams();
    const { products, categories, setSearchQuery } = useAppContext();

    const queryParam = searchParams.get("q") || "";
    const [prevQueryParam, setPrevQueryParam] = useState(queryParam);
    const [inputValue, setInputValue] = useState(queryParam);
    const [selectedCategory, setSelectedCategory] = useState("all");
    const [sortBy, setSortBy] = useState<SortOption>("relevance");

    if (queryParam !== prevQueryParam) {
        setPrevQueryParam(queryParam);
        setInputValue(queryParam);
    }

    const results = useMemo(() => {
        const q = queryParam.trim().toLowerCase();
        let list = q
            ? products.filter(
                  (p) =>
                      p.name.toLowerCase().includes(q) ||
                      p.description.toLowerCase().includes(q) ||
                      p.category.toLowerCase().includes(q) ||
                      p.unit.toLowerCase().includes(q)
              )
            : [...products];

        if (selectedCategory !== "all") {
            list = list.filter((p) => p.category === selectedCategory);
        }

        switch (sortBy) {
            case "price-asc":
                list = [...list].sort((a, b) => a.price - b.price);
                break;
            case "price-desc":
                list = [...list].sort((a, b) => b.price - a.price);
                break;
            case "rating":
                list = [...list].sort((a, b) => b.rating - a.rating);
                break;
            default:
                break;
        }

        return list;
    }, [products, queryParam, selectedCategory, sortBy]);

    const applySearch = (term: string) => {
        const trimmed = term.trim();
        setInputValue(trimmed);
        setSearchQuery(trimmed);
        setSearchParams(trimmed ? { q: trimmed } : {});
    };

    const handleSearch = (e: React.FormEvent) => {
        e.preventDefault();
        applySearch(inputValue);
    };

    const handleClear = () => {
        applySearch("");
        setSelectedCategory("all");
    };

    return (
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 pb-16 min-h-[65vh] animate-fade-in">
            {/* Breadcrumb */}
            <nav className="flex items-center gap-2 text-xs text-app-text-light mb-6">
                <Link to="/" className="hover:text-app-green transition-colors">
                    <HomeIcon className="size-3.5" />
                </Link>
                <span>/</span>
                <span className="font-medium text-app-text">Search</span>
            </nav>

            {/* Header & Controls */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-5">
                <div>
                    <h1 className="text-2xl font-bold text-app-green">
                        {queryParam ? `Search results for "${queryParam}"` : "Search Groceries"}
                    </h1>
                    <p className="text-xs text-app-text-light mt-1">
                        {results.length} {results.length === 1 ? "product" : "products"} found
                    </p>
                </div>

                <div className="flex flex-wrap items-center gap-3">
                    <form onSubmit={handleSearch} className="relative flex-1 sm:flex-initial sm:w-72">
                        <SearchIcon className="size-4 text-app-text-light absolute left-3.5 top-1/2 -translate-y-1/2" />
                        <input
                            type="text"
                            value={inputValue}
                            onChange={(e) => setInputValue(e.target.value)}
                            placeholder="Search for groceries..."
                            className="w-full pl-10 pr-9 py-2 rounded-lg bg-white border border-app-border text-sm focus:border-app-green"
                        />
                        {inputValue && (
                            <button
                                type="button"
                                onClick={handleClear}
                                aria-label="Clear search"
                                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-app-text-light hover:text-app-text"
                            >
                                <XIcon className="size-4" />
                            </button>
                        )}
                    </form>

                    <select
                        value={sortBy}
                        onChange={(e) => setSortBy(e.target.value as SortOption)}
                        className="px-3.5 py-2 rounded-lg bg-white border border-app-border text-sm text-app-text focus:outline-none focus:border-app-green cursor-pointer"
                    >
                        <option value="relevance">Relevance</option>
                        <option value="price-asc">Price: Low to High</option>
                        <option value="price-desc">Price: High to Low</option>
                        <option value="rating">Top Rated</option>
                    </select>
                </div>
            </div>

            {/* Category Quick Filter Strip */}
            <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-3 mb-6">
                <button
                    type="button"
                    onClick={() => setSelectedCategory("all")}
                    className={`px-3.5 py-1.5 rounded-lg text-xs font-medium shrink-0 transition-colors ${
                        selectedCategory === "all"
                            ? "bg-app-green text-white"
                            : "bg-white border border-app-border text-app-text hover:border-app-green"
                    }`}
                >
                    All Categories
                </button>
                {categories.map((cat) => (
                    <button
                        key={cat.slug}
                        type="button"
                        onClick={() => setSelectedCategory(cat.slug)}
                        className={`px-3.5 py-1.5 rounded-lg text-xs font-medium shrink-0 transition-colors ${
                            selectedCategory === cat.slug
                                ? "bg-app-green text-white"
                                : "bg-white border border-app-border text-app-text hover:border-app-green"
                        }`}
                    >
                        {cat.name}
                    </button>
                ))}
            </div>

            {/* Results Grid */}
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
                        Try one of these popular searches or clear your filters.
                    </p>
                    <div className="flex flex-wrap justify-center gap-2 mb-5">
                        {POPULAR_SEARCHES.map((term) => (
                            <button
                                key={term}
                                type="button"
                                onClick={() => applySearch(term)}
                                className="px-3.5 py-1.5 rounded-lg bg-app-cream hover:bg-app-green hover:text-white text-xs font-medium text-app-green transition-colors"
                            >
                                {term}
                            </button>
                        ))}
                    </div>
                    <button
                        type="button"
                        onClick={handleClear}
                        className="px-5 py-2 rounded-lg bg-app-green text-white text-xs font-semibold hover:bg-app-green-light"
                    >
                        Show All Products
                    </button>
                </div>
            )}
        </div>
    );
};

export default SearchResults;
