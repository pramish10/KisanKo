import { Link } from "react-router-dom";
import { MinusIcon, PlusIcon, StarIcon } from "lucide-react";
import type { Product } from "../types";
import { useAppContext } from "../context/AppContext";

interface ProductCardProps {
    product: Product;
}

const ProductCard = ({ product }: ProductCardProps) => {
    const { user, currency, cart, addToCart, updateCartQuantity } = useAppContext();
    const cartItem = cart.find((item) => item.product._id === product._id);

    return (
        <div className="group bg-white rounded-xl border border-app-border hover:border-app-green/35 hover:shadow-md transition-all duration-200 flex flex-col overflow-hidden">
            {/* Top Image Area */}
            <Link
                to={`/product/${product._id}`}
                className="relative bg-app-cream/70 aspect-square p-4 flex-center overflow-hidden"
            >
                {product.discount > 0 && (
                    <span className="absolute top-2.5 left-2.5 px-2 py-0.5 rounded bg-app-orange text-white text-[10px] font-semibold uppercase tracking-wide">
                        {product.discount}% OFF
                    </span>
                )}
                <img
                    src={product.image}
                    alt={product.name}
                    loading="lazy"
                    className="max-h-full max-w-full object-contain group-hover:scale-105 transition-transform duration-300"
                />
            </Link>

            {/* Bottom Details */}
            <div className="p-3.5 flex flex-col flex-1">
                <Link
                    to={`/product/${product._id}`}
                    className="text-sm font-semibold text-app-text hover:text-app-orange transition-colors line-clamp-1"
                >
                    {product.name}
                </Link>

                {/* Rating */}
                <div className="flex items-center gap-1 mt-1 text-xs">
                    <StarIcon className="size-3 text-app-warning fill-app-warning" />
                    <span className="font-medium text-app-text">{product.rating}</span>
                    <span className="text-app-text-light">({product.reviewCount})</span>
                </div>

                {/* Price & Add Control */}
                <div className="mt-auto pt-3 flex items-center justify-between gap-2">
                    <div className="flex items-baseline gap-1 flex-wrap min-w-0">
                        <span className="text-base font-bold text-app-green">
                            {currency}
                            {product.price}
                        </span>
                        <span className="text-[11px] text-app-text-light">/{product.unit}</span>
                        {product.originalPrice > product.price && (
                            <span className="text-xs text-app-text-light line-through ml-0.5">
                                {currency}
                                {product.originalPrice}
                            </span>
                        )}
                    </div>

                    {user &&
                        (cartItem ? (
                            <div className="flex items-center gap-1 bg-app-green text-white rounded-lg px-1 py-0.5 shrink-0">
                                <button
                                    type="button"
                                    onClick={() =>
                                        updateCartQuantity(product._id, cartItem.quantity - 1)
                                    }
                                    aria-label="Decrease quantity"
                                    className="size-6 rounded hover:bg-white/20 flex-center"
                                >
                                    <MinusIcon className="size-3" />
                                </button>
                                <span className="text-xs font-semibold min-w-4 text-center">
                                    {cartItem.quantity}
                                </span>
                                <button
                                    type="button"
                                    onClick={() =>
                                        updateCartQuantity(product._id, cartItem.quantity + 1)
                                    }
                                    aria-label="Increase quantity"
                                    className="size-6 rounded hover:bg-white/20 flex-center"
                                >
                                    <PlusIcon className="size-3" />
                                </button>
                            </div>
                        ) : (
                            <button
                                type="button"
                                onClick={() => addToCart(product, 1)}
                                disabled={product.stock === 0}
                                aria-label={`Add ${product.name} to cart`}
                                className="size-7 rounded-md bg-app-green hover:bg-app-orange text-white flex-center shrink-0 transition-colors disabled:opacity-50"
                            >
                                <PlusIcon className="size-4" />
                            </button>
                        ))}
                </div>
            </div>
        </div>
    );
};

export default ProductCard;
