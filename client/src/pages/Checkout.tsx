import { Link } from "react-router-dom";
import { ArrowLeftIcon, ShoppingBagIcon } from "lucide-react";
import { useAppContext } from "../context/AppContext";

const Checkout = () => {
    const { currency, cartCount, cartTotal } = useAppContext();

    return (
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12 animate-fade-in">
            <Link
                to="/products"
                className="inline-flex items-center gap-1.5 text-sm font-medium text-app-text-light hover:text-app-green mb-6"
            >
                <ArrowLeftIcon className="size-4" />
                Continue Shopping
            </Link>

            <div className="bg-white rounded-3xl border border-app-border p-10 text-center space-y-4">
                <div className="size-16 rounded-full bg-app-green/10 text-app-green flex-center mx-auto">
                    <ShoppingBagIcon className="size-8" />
                </div>
                <h1 className="text-3xl font-serif text-app-green">Checkout</h1>
                <p className="text-sm text-app-text-light max-w-md mx-auto">
                    {cartCount} {cartCount === 1 ? "item" : "items"} ready · Total{" "}
                    <strong className="text-app-green">
                        {currency}
                        {cartTotal.toFixed(2)}
                    </strong>
                    . Complete address selection and payment integration in the upcoming chapter.
                </p>
            </div>
        </div>
    );
};

export default Checkout;
