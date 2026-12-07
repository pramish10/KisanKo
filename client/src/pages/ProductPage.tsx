import { useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
    ArrowLeftIcon,
    ArrowRightIcon,
    CheckIcon,
    EditIcon,
    HomeIcon,
    MinusIcon,
    PlusIcon,
    ShoppingCartIcon,
    StarIcon,
    StoreIcon,
} from "lucide-react";
import { useAppContext } from "../context/AppContext";
import ProductCard from "../components/ProductCard";
import DummyReviewsSection from "../assets/DummyReviewsSection";

const ProductPage = () => {
    const { id } = useParams<{ id: string }>();
    const navigate = useNavigate();
    const { user, isSeller, currency, products, categories, addToCart } = useAppContext();

    const product = useMemo(() => products.find((p) => p._id === id), [products, id]);
    const [quantity, setQuantity] = useState(1);

    const relatedProducts = useMemo(() => {
        if (!product) return [];
        const sameCat = products.filter(
            (p) => p.category === product.category && p._id !== product._id
        );
        if (sameCat.length >= 5) return sameCat.slice(0, 5);
        const others = products.filter(
            (p) => p.category !== product.category && p._id !== product._id
        );
        return [...sameCat, ...others].slice(0, 5);
    }, [products, product]);

    if (!product) {
        return (
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20 text-center">
                <h1 className="text-2xl font-bold text-app-green mb-2">Product Not Found</h1>
                <p className="text-sm text-app-text-light mb-6">
                    The item you are looking for could not be found.
                </p>
                <Link
                    to="/products"
                    className="inline-block px-6 py-2.5 rounded-lg bg-app-green text-white text-sm font-semibold hover:bg-app-green-light"
                >
                    Back to Products
                </Link>
            </div>
        );
    }

    const categoryObj = categories.find((c) => c.slug === product.category);
    const categoryName = categoryObj ? categoryObj.name : product.category;

    return (
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 pb-16 animate-fade-in">
            {/* Breadcrumb */}
            <nav className="flex items-center gap-2 text-xs text-app-text-light flex-wrap">
                <Link to="/" className="hover:text-app-green transition-colors">
                    <HomeIcon className="size-3.5" />
                </Link>
                <span>/</span>
                <Link to="/products" className="hover:text-app-green transition-colors">
                    Products
                </Link>
                <span>/</span>
                <Link
                    to={`/products/${product.category}`}
                    className="hover:text-app-green transition-colors capitalize"
                >
                    {categoryName}
                </Link>
                <span>/</span>
                <span className="font-semibold text-app-text truncate">{product.name}</span>
            </nav>

            {/* Back Button */}
            <button
                type="button"
                onClick={() => navigate(-1)}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-app-text-light hover:text-app-green mt-3 mb-5 transition-colors"
            >
                <ArrowLeftIcon className="size-3.5" />
                Back
            </button>

            {/* Main Product Details Card */}
            <div className="bg-white rounded-2xl border border-app-border p-6 sm:p-10 grid grid-cols-1 md:grid-cols-2 gap-10 items-center">
                {/* Left: Product Image */}
                <div className="relative bg-app-cream/60 rounded-xl p-8 flex-center min-h-[280px] sm:min-h-[360px]">
                    {product.discount > 0 && (
                        <span className="absolute top-3.5 left-3.5 px-2.5 py-1 rounded bg-app-orange text-white text-xs font-semibold">
                            {product.discount}% OFF
                        </span>
                    )}
                    <img
                        src={product.image}
                        alt={product.name}
                        className="max-h-72 sm:max-h-80 w-auto object-contain"
                    />
                </div>

                {/* Right: Product Information, Ratings & Pricing */}
                <div>
                    <p className="text-xs text-app-text-light capitalize">{categoryName}</p>
                    <h1 className="text-2xl sm:text-3xl font-bold text-app-green mt-1">
                        {product.name}
                    </h1>

                    {/* Ratings */}
                    <div className="flex items-center gap-1.5 mt-2.5">
                        <div className="flex items-center gap-0.5">
                            {[1, 2, 3, 4, 5].map((star) => (
                                <StarIcon
                                    key={star}
                                    className={`size-4 ${
                                        star <= Math.round(product.rating)
                                            ? "text-app-warning fill-app-warning"
                                            : "text-app-border"
                                    }`}
                                />
                            ))}
                        </div>
                        <span className="text-sm font-semibold text-app-text">
                            {product.rating}
                        </span>
                        <span className="text-xs text-app-text-light">
                            ({product.reviewCount} reviews)
                        </span>
                    </div>

                    {/* Pricing */}
                    <div className="flex items-baseline gap-2.5 mt-5">
                        <span className="text-3xl font-bold text-app-green">
                            {currency}
                            {product.price}
                        </span>
                        {product.originalPrice > product.price && (
                            <span className="text-base text-app-text-light line-through">
                                {currency}
                                {product.originalPrice}
                            </span>
                        )}
                        <span className="text-sm text-app-text-light">/{product.unit}</span>
                    </div>

                    {/* Description */}
                    <p className="text-sm text-app-text-light mt-4 leading-relaxed">
                        {product.description}
                    </p>

                    {/* Stock */}
                    <p
                        className={`inline-flex items-center gap-1.5 text-xs font-medium mt-4 ${
                            product.stock > 0 ? "text-app-success" : "text-app-error"
                        }`}
                    >
                        <CheckIcon className="size-3.5" />
                        {product.stock > 0
                            ? `In Stock (${product.stock} available)`
                            : "Out of Stock"}
                    </p>

                    {/* Quantity Stepper + Add to Cart (Customer) or Seller Preview Actions */}
                    {user ? (
                        <div className="flex items-center gap-3 mt-6">
                            <div className="flex items-center border border-app-border rounded-lg overflow-hidden bg-white">
                                <button
                                    type="button"
                                    onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                                    aria-label="Decrease quantity"
                                    className="px-3 py-2.5 hover:bg-app-cream text-app-green transition-colors"
                                >
                                    <MinusIcon className="size-4" />
                                </button>
                                <span className="min-w-10 text-center text-sm font-semibold text-app-text">
                                    {quantity}
                                </span>
                                <button
                                    type="button"
                                    onClick={() => setQuantity((q) => Math.min(product.stock, q + 1))}
                                    aria-label="Increase quantity"
                                    className="px-3 py-2.5 hover:bg-app-cream text-app-green transition-colors"
                                >
                                    <PlusIcon className="size-4" />
                                </button>
                            </div>

                            <button
                                type="button"
                                onClick={() => addToCart(product, quantity)}
                                disabled={product.stock === 0}
                                className="flex-1 py-3 px-6 rounded-lg bg-app-green hover:bg-app-green-light text-white text-sm font-semibold flex-center gap-2 transition-colors disabled:opacity-50"
                            >
                                <ShoppingCartIcon className="size-4" />
                                Add to Cart
                            </button>
                        </div>
                    ) : (
                        isSeller && (
                            <div className="flex flex-wrap items-center gap-3 mt-6">
                                <Link
                                    to={`/seller/products/${product._id}/edit`}
                                    className="inline-flex items-center gap-2 py-2.5 px-5 rounded-lg bg-app-green hover:bg-app-green-light text-white text-sm font-semibold transition-colors"
                                >
                                    <EditIcon className="size-4" />
                                    Edit Product
                                </Link>
                                <Link
                                    to="/seller"
                                    className="inline-flex items-center gap-2 py-2.5 px-4 rounded-lg border border-app-border hover:border-app-green text-app-green text-sm font-medium transition-colors"
                                >
                                    <StoreIcon className="size-4" />
                                    Seller Panel
                                </Link>
                            </div>
                        )
                    )}
                </div>
            </div>

            {/* Customer Reviews */}
            <DummyReviewsSection product={product} />

            {/* Related Products (5-Column Grid) */}
            {relatedProducts.length > 0 && (
                <section className="mt-14">
                    <div className="flex items-end justify-between gap-4">
                        <div>
                            <h2 className="text-2xl font-bold text-app-green">Related Products</h2>
                            <p className="text-xs text-app-text-light mt-1 lowercase">
                                More from {categoryName}
                            </p>
                        </div>
                        <Link
                            to={`/products/${product.category}`}
                            className="inline-flex items-center gap-1 text-sm font-medium text-app-green hover:text-app-orange transition-colors"
                        >
                            View All
                            <ArrowRightIcon className="size-4" />
                        </Link>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4 mt-5">
                        {relatedProducts.map((item) => (
                            <ProductCard key={item._id} product={item} />
                        ))}
                    </div>
                </section>
            )}
        </div>
    );
};

export default ProductPage;
