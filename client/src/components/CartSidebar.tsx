import { Link, useLocation, useNavigate } from "react-router-dom";
import {
    ShoppingCartIcon,
    XIcon,
    PlusIcon,
    MinusIcon,
    Trash2Icon,
    TruckIcon,
    ArrowRightIcon,
} from "lucide-react";
import { useAppContext } from "../context/AppContext";

const FREE_DELIVERY_THRESHOLD = 500;

const CartSidebar = () => {
    const {
        currency,
        user,
        cart,
        cartOpen,
        setCartOpen,
        cartCount,
        cartSubtotal,
        deliveryFee,
        tax,
        cartTotal,
        updateCartQuantity,
        removeFromCart,
        clearCart,
    } = useAppContext();

    const navigate = useNavigate();
    const { pathname } = useLocation();
    const isPanelRoute =
        pathname.startsWith("/admin") ||
        pathname.startsWith("/seller") ||
        pathname.startsWith("/delivery");

    if (!cartOpen || !user || isPanelRoute) return null;

    const amountRemaining = Math.max(0, FREE_DELIVERY_THRESHOLD - cartSubtotal);

    const handleCheckout = () => {
        setCartOpen(false);
        navigate("/checkout");
    };

    return (
        <div className="fixed inset-0 z-50 flex justify-end">
            {/* Backdrop */}
            <div
                onClick={() => setCartOpen(false)}
                className="fixed inset-0 bg-black/45 backdrop-blur-xs"
            />

            {/* Sidebar Drawer */}
            <aside className="relative w-full max-w-md bg-white h-full shadow-2xl flex flex-col animate-slide-in-right">
                {/* Header */}
                <div className="px-6 py-4 border-b border-app-border flex items-center justify-between">
                    <div className="flex items-center gap-2.5">
                        <ShoppingCartIcon className="size-5 text-app-green" />
                        <h2 className="text-lg font-bold text-app-green">
                            Your Cart{" "}
                            <span className="text-sm font-normal text-app-text-light">
                                ({cartCount})
                            </span>
                        </h2>
                    </div>
                    <button
                        type="button"
                        onClick={() => setCartOpen(false)}
                        aria-label="Close cart"
                        className="p-1.5 rounded-lg hover:bg-app-cream text-app-text-light hover:text-app-text transition-colors"
                    >
                        <XIcon className="size-5" />
                    </button>
                </div>

                {/* Free Delivery Notice */}
                {cart.length > 0 && (
                    <div className="px-6 py-2.5 bg-app-cream border-b border-app-border flex items-center gap-2 text-xs text-app-green font-medium">
                        <TruckIcon className="size-4 text-app-orange shrink-0" />
                        {amountRemaining === 0 ? (
                            <span>You unlocked FREE delivery on this order!</span>
                        ) : (
                            <span>
                                Add{" "}
                                <strong className="text-app-orange">
                                    {currency}
                                    {amountRemaining.toFixed(2)}
                                </strong>{" "}
                                more for FREE delivery
                            </span>
                        )}
                    </div>
                )}

                {/* Items List */}
                <div className="flex-1 overflow-y-auto px-6 py-4 space-y-3">
                    {cart.length === 0 ? (
                        <div className="h-full flex-center flex-col text-center py-12">
                            <div className="size-16 rounded-full bg-app-cream flex-center mb-4">
                                <ShoppingCartIcon className="size-7 text-app-green/40" />
                            </div>
                            <h3 className="text-base font-bold text-app-green mb-1">
                                Your cart is empty
                            </h3>
                            <p className="text-xs text-app-text-light max-w-xs mb-5">
                                Add fresh groceries to get started with same-day delivery.
                            </p>
                            <Link
                                to="/products"
                                onClick={() => setCartOpen(false)}
                                className="px-5 py-2.5 rounded-lg bg-app-green text-white text-sm font-medium hover:bg-app-green-light transition-colors"
                            >
                                Browse Products
                            </Link>
                        </div>
                    ) : (
                        cart.map(({ product, quantity }) => (
                            <div
                                key={product._id}
                                className="rounded-xl p-3 border border-app-border flex items-center gap-3.5"
                            >
                                <Link
                                    to={`/product/${product._id}`}
                                    onClick={() => setCartOpen(false)}
                                    className="size-16 rounded-lg bg-app-cream p-2 flex-center shrink-0"
                                >
                                    <img
                                        src={product.image}
                                        alt={product.name}
                                        className="max-h-full max-w-full object-contain"
                                    />
                                </Link>

                                <div className="flex-1 min-w-0">
                                    <div className="flex items-start justify-between gap-2">
                                        <Link
                                            to={`/product/${product._id}`}
                                            onClick={() => setCartOpen(false)}
                                            className="text-sm font-semibold text-app-text hover:text-app-orange line-clamp-1"
                                        >
                                            {product.name}
                                        </Link>
                                        <button
                                            type="button"
                                            onClick={() => removeFromCart(product._id)}
                                            aria-label={`Remove ${product.name}`}
                                            className="text-app-text-light hover:text-app-error p-0.5"
                                        >
                                            <Trash2Icon className="size-4" />
                                        </button>
                                    </div>
                                    <p className="text-xs text-app-text-light mt-0.5">
                                        {currency}
                                        {product.price} / {product.unit}
                                    </p>

                                    <div className="flex items-center justify-between mt-2.5">
                                        <div className="flex items-center border border-app-border rounded-lg overflow-hidden">
                                            <button
                                                type="button"
                                                onClick={() =>
                                                    updateCartQuantity(product._id, quantity - 1)
                                                }
                                                className="px-2 py-1 hover:bg-app-cream text-app-green"
                                                aria-label="Decrease quantity"
                                            >
                                                <MinusIcon className="size-3.5" />
                                            </button>
                                            <span className="px-2.5 text-xs font-semibold">
                                                {quantity}
                                            </span>
                                            <button
                                                type="button"
                                                onClick={() =>
                                                    updateCartQuantity(product._id, quantity + 1)
                                                }
                                                className="px-2 py-1 hover:bg-app-cream text-app-green"
                                                aria-label="Increase quantity"
                                            >
                                                <PlusIcon className="size-3.5" />
                                            </button>
                                        </div>

                                        <span className="text-sm font-bold text-app-green">
                                            {currency}
                                            {(product.price * quantity).toFixed(2)}
                                        </span>
                                    </div>
                                </div>
                            </div>
                        ))
                    )}
                </div>

                {/* Footer with Subtotal Calculations */}
                {cart.length > 0 && (
                    <div className="border-t border-app-border bg-app-cream/50 px-6 py-5 space-y-4">
                        <div className="space-y-2 text-sm">
                            <div className="flex items-center justify-between text-app-text-light">
                                <span>Subtotal</span>
                                <span className="font-medium text-app-text">
                                    {currency}
                                    {cartSubtotal.toFixed(2)}
                                </span>
                            </div>
                            <div className="flex items-center justify-between text-app-text-light">
                                <span>Delivery</span>
                                <span
                                    className={`font-medium ${
                                        deliveryFee === 0 ? "text-app-success" : "text-app-text"
                                    }`}
                                >
                                    {deliveryFee === 0
                                        ? "Free"
                                        : `${currency}${deliveryFee.toFixed(2)}`}
                                </span>
                            </div>
                            <div className="flex items-center justify-between text-app-text-light">
                                <span>Tax</span>
                                <span className="font-medium text-app-text">
                                    {currency}
                                    {tax.toFixed(2)}
                                </span>
                            </div>
                            <div className="pt-2.5 border-t border-app-border flex items-center justify-between">
                                <span className="font-bold text-app-green">Total</span>
                                <span className="text-lg font-bold text-app-green">
                                    {currency}
                                    {cartTotal.toFixed(2)}
                                </span>
                            </div>
                        </div>

                        <div className="space-y-2">
                            <button
                                type="button"
                                onClick={handleCheckout}
                                className="w-full py-3 px-4 rounded-lg bg-app-green hover:bg-app-green-light text-white font-semibold text-sm flex-center gap-2 transition-colors"
                            >
                                Proceed to Checkout
                                <ArrowRightIcon className="size-4" />
                            </button>
                            <button
                                type="button"
                                onClick={clearCart}
                                className="w-full py-1.5 text-xs text-app-text-light hover:text-app-error transition-colors"
                            >
                                Clear Cart
                            </button>
                        </div>
                    </div>
                )}
            </aside>
        </div>
    );
};

export default CartSidebar;
