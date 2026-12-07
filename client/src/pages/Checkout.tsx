import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
    BanknoteIcon,
    CheckCircle2Icon,
    CreditCardIcon,
    HomeIcon,
    MapPinIcon,
    PlusIcon,
    ShieldCheckIcon,
    ShoppingCartIcon,
} from "lucide-react";
import toast from "react-hot-toast";
import { useAppContext } from "../context/AppContext";
import { triggerNotificationsRefresh } from "../utils/notifications";
import Loading from "../components/Loading";

const Checkout = () => {
    const {
        currency,
        user,
        authLoading,
        axios,
        cart,
        cartCount,
        cartSubtotal,
        deliveryFee,
        tax,
        cartTotal,
        addresses,
        fetchAddresses,
        setCartItems,
        fetchUserOrders,
    } = useAppContext();

    const navigate = useNavigate();

    const defaultAddress = addresses.find((a) => a.isDefault) || addresses[0];
    const [selectedAddressId, setSelectedAddressId] = useState<string>(
        defaultAddress?._id || ""
    );
    const [paymentMethod, setPaymentMethod] = useState<"cash" | "online">("cash");
    const [placingOrder, setPlacingOrder] = useState(false);

    useEffect(() => {
        if (!authLoading && !user) {
            navigate("/login", { replace: true });
            return;
        }
        if (user) {
            fetchAddresses();
        }
    }, [authLoading, user, navigate, fetchAddresses]);

    if (authLoading) return <Loading />;
    if (!user) return null;

    const activeAddress =
        addresses.find((a) => a._id === selectedAddressId) || defaultAddress || null;

    const handlePlaceOrder = async () => {
        try {
            if (!user) {
                toast.error("Please sign in to place an order");
                navigate("/login");
                return;
            }
            if (cart.length === 0) {
                toast.error("Your cart is empty");
                return;
            }
            if (!activeAddress) {
                toast.error("Please select an address");
                navigate("/addresses");
                return;
            }

            setPlacingOrder(true);

            const orderPayload = {
                userId: user._id,
                items: cart.map(({ product, quantity }) => ({
                    product: product._id,
                    quantity,
                })),
                address: activeAddress._id,
            };

            // Place Order with COD
            if (paymentMethod === "cash") {
                const { data } = await axios.post("/api/order/cod", orderPayload);
                if (data.success) {
                    toast.success(data.message);
                    setCartItems({});
                    await fetchUserOrders();
                    triggerNotificationsRefresh();
                    navigate("/orders");
                } else {
                    toast.error(data.message);
                }
            } else {
                // Place Order with Stripe
                const { data } = await axios.post("/api/order/stripe", orderPayload);
                if (data.success && data.url) {
                    window.location.replace(data.url);
                } else {
                    toast.error(data.message);
                }
            }
        } catch (error) {
            const message = error instanceof Error ? error.message : "Something went wrong";
            toast.error(message);
        } finally {
            setPlacingOrder(false);
        }
    };

    if (cart.length === 0) {
        return (
            <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-16 text-center min-h-[60vh] flex-center flex-col animate-fade-in">
                <div className="size-16 rounded-full bg-app-cream-dark flex-center mb-4">
                    <ShoppingCartIcon className="size-8 text-app-green/45" />
                </div>
                <h1 className="text-2xl font-bold text-app-green mb-2">Your Cart is Empty</h1>
                <p className="text-sm text-app-text-light max-w-sm mb-6">
                    Add fresh organic produce and groceries before heading to checkout.
                </p>
                <Link
                    to="/products"
                    className="px-6 py-2.5 rounded-lg bg-app-green hover:bg-app-green-light text-white text-sm font-semibold transition-colors"
                >
                    Browse Products
                </Link>
            </div>
        );
    }

    return (
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-6 pb-16 animate-fade-in">
            {/* Breadcrumb */}
            <nav className="flex items-center gap-2 text-xs text-app-text-light mb-5">
                <Link to="/" className="hover:text-app-green transition-colors">
                    <HomeIcon className="size-3.5" />
                </Link>
                <span>/</span>
                <span className="font-medium text-app-text">Checkout</span>
            </nav>

            <h1 className="text-2xl sm:text-3xl font-bold text-app-green mb-6">Checkout</h1>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
                {/* Left 2 Columns: Delivery Address & Payment Method */}
                <div className="lg:col-span-2 space-y-6">
                    {/* 1. Delivery Address */}
                    <section className="bg-white rounded-xl border border-app-border p-6">
                        <div className="flex items-center justify-between gap-4 mb-4">
                            <h2 className="text-base font-bold text-app-green flex items-center gap-2">
                                <MapPinIcon className="size-4.5 text-app-orange" />
                                Delivery Address
                            </h2>
                            <Link
                                to="/addresses"
                                className="inline-flex items-center gap-1 text-xs font-semibold text-app-green hover:text-app-orange transition-colors"
                            >
                                <PlusIcon className="size-3.5" />
                                Manage Addresses
                            </Link>
                        </div>

                        {addresses.length === 0 ? (
                            <div className="rounded-lg border border-dashed border-app-border p-6 text-center">
                                <p className="text-sm text-app-text-light mb-3">
                                    No saved addresses found.
                                </p>
                                <Link
                                    to="/addresses"
                                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-app-green text-white text-xs font-semibold"
                                >
                                    <PlusIcon className="size-3.5" />
                                    Add Delivery Address
                                </Link>
                            </div>
                        ) : (
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                                {addresses.map((addr) => {
                                    const isSelected = activeAddress?._id === addr._id;
                                    return (
                                        <button
                                            key={addr._id}
                                            type="button"
                                            onClick={() => setSelectedAddressId(addr._id)}
                                            className={`text-left rounded-xl border p-4 transition-all ${
                                                isSelected
                                                    ? "border-app-green bg-app-cream/50 ring-1 ring-app-green/20"
                                                    : "border-app-border hover:border-app-green/40"
                                            }`}
                                        >
                                            <div className="flex items-center justify-between gap-2 mb-1.5">
                                                <span className="text-sm font-bold text-app-green">
                                                    {addr.label}
                                                </span>
                                                {isSelected && (
                                                    <CheckCircle2Icon className="size-4 text-app-green shrink-0" />
                                                )}
                                            </div>
                                            <p className="text-xs text-app-text font-medium">
                                                {addr.address}
                                            </p>
                                            <p className="text-xs text-app-text-light mt-0.5">
                                                {addr.city}, {addr.state} {addr.zip}
                                            </p>
                                        </button>
                                    );
                                })}
                            </div>
                        )}
                    </section>

                    {/* 2. Payment Method */}
                    <section className="bg-white rounded-xl border border-app-border p-6">
                        <h2 className="text-base font-bold text-app-green flex items-center gap-2 mb-4">
                            <CreditCardIcon className="size-4.5 text-app-orange" />
                            Payment Method
                        </h2>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                            <button
                                type="button"
                                onClick={() => setPaymentMethod("cash")}
                                className={`text-left rounded-xl border p-4 flex items-start gap-3 transition-all ${
                                    paymentMethod === "cash"
                                        ? "border-app-green bg-app-cream/50 ring-1 ring-app-green/20"
                                        : "border-app-border hover:border-app-green/40"
                                }`}
                            >
                                <div className="size-9 rounded-lg bg-app-cream flex-center text-app-green shrink-0">
                                    <BanknoteIcon className="size-5" />
                                </div>
                                <div className="flex-1 min-w-0">
                                    <div className="flex items-center justify-between gap-2">
                                        <span className="text-sm font-bold text-app-green">
                                            Cash on Delivery
                                        </span>
                                        {paymentMethod === "cash" && (
                                            <CheckCircle2Icon className="size-4 text-app-green shrink-0" />
                                        )}
                                    </div>
                                    <p className="text-xs text-app-text-light mt-1">
                                        Pay in cash upon receiving your fresh order
                                    </p>
                                </div>
                            </button>

                            <button
                                type="button"
                                onClick={() => setPaymentMethod("online")}
                                className={`text-left rounded-xl border p-4 flex items-start gap-3 transition-all ${
                                    paymentMethod === "online"
                                        ? "border-app-green bg-app-cream/50 ring-1 ring-app-green/20"
                                        : "border-app-border hover:border-app-green/40"
                                }`}
                            >
                                <div className="size-9 rounded-lg bg-app-cream flex-center text-app-orange shrink-0">
                                    <CreditCardIcon className="size-5" />
                                </div>
                                <div className="flex-1 min-w-0">
                                    <div className="flex items-center justify-between gap-2">
                                        <span className="text-sm font-bold text-app-green">
                                            Online Payment
                                        </span>
                                        {paymentMethod === "online" && (
                                            <CheckCircle2Icon className="size-4 text-app-green shrink-0" />
                                        )}
                                    </div>
                                    <p className="text-xs text-app-text-light mt-1">
                                        Pay instantly via Card / eSewa / Khalti
                                    </p>
                                </div>
                            </button>
                        </div>
                    </section>
                </div>

                {/* Right Column: Order Summary */}
                <aside className="bg-white rounded-xl border border-app-border p-6 lg:sticky lg:top-24 space-y-5">
                    <h2 className="text-base font-bold text-app-green">
                        Order Summary ({cartCount} {cartCount === 1 ? "item" : "items"})
                    </h2>

                    {/* Cart Items */}
                    <div className="space-y-3 max-h-64 overflow-y-auto pr-1 pb-4 border-b border-app-border">
                        {cart.map(({ product, quantity }) => (
                            <div
                                key={product._id}
                                className="flex items-center justify-between gap-3"
                            >
                                <div className="flex items-center gap-2.5 min-w-0">
                                    <div className="size-11 rounded-lg bg-app-cream p-1.5 flex-center shrink-0">
                                        <img
                                            src={product.image}
                                            alt={product.name}
                                            className="max-h-full max-w-full object-contain"
                                        />
                                    </div>
                                    <div className="min-w-0">
                                        <p className="text-xs font-semibold text-app-text truncate">
                                            {product.name}
                                        </p>
                                        <p className="text-[11px] text-app-text-light">
                                            {product.unit} × {quantity}
                                        </p>
                                    </div>
                                </div>
                                <span className="text-xs font-bold text-app-green shrink-0">
                                    {currency}
                                    {(product.price * quantity).toFixed(2)}
                                </span>
                            </div>
                        ))}
                    </div>

                    {/* Totals */}
                    <div className="space-y-2.5 text-sm">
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
                            <span>Tax (8%)</span>
                            <span className="font-medium text-app-text">
                                {currency}
                                {tax.toFixed(2)}
                            </span>
                        </div>
                        <div className="pt-3 border-t border-app-border flex items-center justify-between">
                            <span className="font-bold text-app-green">Total</span>
                            <span className="text-lg font-bold text-app-green">
                                {currency}
                                {cartTotal.toFixed(2)}
                            </span>
                        </div>
                    </div>

                    <button
                        type="button"
                        disabled={placingOrder}
                        onClick={handlePlaceOrder}
                        className="w-full py-3 rounded-lg bg-app-green hover:bg-app-green-light text-white text-sm font-semibold transition-colors disabled:opacity-60 cursor-pointer"
                    >
                        {placingOrder
                            ? "Processing..."
                            : paymentMethod === "cash"
                              ? "Place Order"
                              : "Proceed to Checkout"}
                    </button>

                    <p className="flex items-center justify-center gap-1.5 text-[11px] text-app-text-light">
                        <ShieldCheckIcon className="size-3.5 text-app-green" />
                        100% Secure Checkout · Freshness Guaranteed
                    </p>
                </aside>
            </div>
        </div>
    );
};

export default Checkout;
