import { useEffect, useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { StoreIcon, XIcon } from "lucide-react";
import toast from "react-hot-toast";
import { useAppContext } from "../../context/AppContext";
import { heroSectionData } from "../../assets/assets";

export default function SellerLogin() {
    const {
        isSeller,
        setIsSeller,
        setSeller,
        fetchSeller,
        clearOtherRoleSessions,
        navigate,
        axios,
    } = useAppContext();
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [loading, setLoading] = useState(false);

    const onSubmitHandler = async (event: FormEvent) => {
        try {
            event.preventDefault();
            setLoading(true);
            const { data } = await axios.post("/api/seller/login", { email, password });
            if (data.success) {
                clearOtherRoleSessions("seller");
                setIsSeller(true);
                if (data.seller) {
                    setSeller(data.seller);
                } else {
                    await fetchSeller();
                }
                navigate("/seller");
            } else {
                toast.error(data.message);
            }
        } catch (error) {
            const message = error instanceof Error ? error.message : "Something went wrong";
            toast.error(message);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        if (isSeller) {
            navigate("/seller");
        }
    }, [isSeller, navigate]);

    return (
        !isSeller && (
            <div className="min-h-screen flex">
                {/* Left Side */}
                <div className="hidden lg:flex lg:w-1/2 bg-app-green relative items-center justify-center">
                    <img
                        src={heroSectionData.hero_image}
                        alt=""
                        className="absolute inset-0 object-cover h-full w-full bg-center opacity-10"
                    />
                    <div className="relative text-center px-12">
                        <h2 className="text-4xl font-semibold text-white mb-4">Seller Portal</h2>
                        <p className="text-white/60 font-serif text-xl max-w-sm mx-auto">
                            Manage your products, inventory, and customer orders in one place.
                        </p>
                    </div>
                </div>

                {/* Right Side Form */}
                <div className="relative flex-1 flex-center px-4 py-12 bg-app-cream">
                    <Link
                        to="/"
                        aria-label="Back to home"
                        title="Back to home"
                        className="absolute top-6 right-6 p-2 rounded-full bg-white border border-app-border text-app-text-light hover:text-app-green hover:border-app-green/30 shadow-xs transition-colors"
                    >
                        <XIcon className="size-5" />
                    </Link>
                    <div className="w-full max-w-md">
                        <div className="text-center mb-8">
                            <div className="flex-center gap-2 mb-4">
                                <StoreIcon className="size-7 text-app-green" />
                                <span className="text-2xl font-semibold text-app-green">KisanKo</span>
                            </div>
                            <h1 className="text-2xl font-semibold text-app-green mb-2">Seller Login</h1>
                            <p className="text-sm text-app-text-light">
                                Sign in with your seller credentials to access the dashboard
                            </p>
                        </div>

                        <form
                            onSubmit={onSubmitHandler}
                            className="bg-white rounded-2xl p-8 space-y-5 border border-app-border shadow-sm"
                        >
                            <div>
                                <label className="block text-sm font-medium text-app-green mb-1.5">
                                    Email
                                </label>
                                <input
                                    type="email"
                                    required
                                    value={email}
                                    onChange={(e) => setEmail(e.target.value)}
                                    className="w-full px-4 py-2.5 rounded-xl border border-app-border focus:border-app-green outline-none text-sm transition-colors"
                                    placeholder="Enter your email"
                                />
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-app-green mb-1.5">
                                    Password
                                </label>
                                <input
                                    type="password"
                                    required
                                    value={password}
                                    onChange={(e) => setPassword(e.target.value)}
                                    className="w-full px-4 py-2.5 rounded-xl border border-app-border focus:border-app-green outline-none text-sm transition-colors"
                                    placeholder="••••••••"
                                />
                            </div>
                            <button
                                type="submit"
                                disabled={loading}
                                className="w-full py-3 bg-app-green text-white font-semibold rounded-xl hover:bg-app-green-light transition-colors disabled:opacity-60 cursor-pointer"
                            >
                                {loading ? "Signing in..." : "Login"}
                            </button>
                        </form>
                    </div>
                </div>
            </div>
        )
    );
}
