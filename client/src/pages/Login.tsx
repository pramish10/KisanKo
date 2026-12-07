import { useState } from "react";
import { Link } from "react-router-dom";
import { BikeIcon, MailIcon, LockIcon, UserIcon, PhoneIcon, XIcon } from "lucide-react";
import toast from "react-hot-toast";
import { useAppContext } from "../context/AppContext";
import { heroSectionData } from "../assets/assets";

const Login = () => {
    const { loginUser, registerUser, user, isSeller, isDelivery, isAdmin } = useAppContext();
    const activeNonCustomerRole = !user
        ? isSeller
            ? { label: "Seller", to: "/seller" }
            : isDelivery
              ? { label: "Delivery Partner", to: "/delivery" }
              : isAdmin
                ? { label: "Admin", to: "/admin" }
                : null
        : null;

    const [mode, setMode] = useState<"login" | "register">("login");
    const [name, setName] = useState("");
    const [email, setEmail] = useState("");
    const [phone, setPhone] = useState("");
    const [password, setPassword] = useState("");
    const [submitting, setSubmitting] = useState(false);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!email.trim() || !password.trim()) {
            toast.error("Please fill in your email and password");
            return;
        }
        setSubmitting(true);
        try {
            if (mode === "register") {
                if (!name.trim()) {
                    toast.error("Please enter your full name");
                    return;
                }
                const created = await registerUser(
                    name.trim(),
                    email.trim(),
                    phone.trim() || "+977 980-0000000",
                    password
                );
                if (created) {
                    setName("");
                    setPhone("");
                    setPassword("");
                    setMode("login");
                }
            } else {
                await loginUser(email.trim(), password);
            }
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <div className="min-h-screen grid grid-cols-1 lg:grid-cols-2 bg-app-cream">
            {/* Left Welcome Panel */}
            <div className="hidden lg:flex flex-col items-center justify-center relative bg-app-green text-white p-12 text-center overflow-hidden">
                <img
                    src={heroSectionData.hero_image}
                    alt="Fresh organic produce"
                    className="absolute inset-0 w-full h-full object-cover opacity-20"
                />
                <div className="relative z-10 max-w-md">
                    <h1 className="text-4xl font-bold tracking-tight">
                        {mode === "login" ? "Welcome back to KisanKo" : "Join KisanKo today"}
                    </h1>
                    <p className="font-serif text-lg text-white/80 mt-4 leading-relaxed">
                        Fresh groceries and organic produce,
                        <br />
                        delivered to your doorstep.
                    </p>
                </div>
            </div>

            {/* Right Form Panel */}
            <div className="relative flex items-center justify-center px-6 sm:px-12 py-12 bg-app-cream">
                <Link
                    to="/"
                    aria-label="Back to home"
                    title="Back to home"
                    className="absolute top-6 right-6 p-2 rounded-full bg-white border border-app-border text-app-text-light hover:text-app-green hover:border-app-green/30 shadow-xs transition-colors"
                >
                    <XIcon className="size-5" />
                </Link>
                <div className="w-full max-w-md">
                    {/* Centered Brand Logo & Title */}
                    <div className="text-center">
                        <Link to="/" className="inline-flex items-center gap-2 text-app-green">
                            <BikeIcon className="size-6" />
                            <span className="text-2xl font-bold tracking-tight">KisanKo</span>
                        </Link>

                        <h2 className="text-2xl font-bold text-app-text mt-6">
                            {mode === "login" ? "Sign in to your account" : "Create your account"}
                        </h2>

                        <p className="text-sm text-app-text-light mt-1.5">
                            {mode === "login" ? (
                                <>
                                    Don&apos;t have an account?{" "}
                                    <button
                                        type="button"
                                        onClick={() => setMode("register")}
                                        className="font-semibold text-app-green hover:text-app-orange transition-colors"
                                    >
                                        Create one
                                    </button>
                                </>
                            ) : (
                                <>
                                    Already have an account?{" "}
                                    <button
                                        type="button"
                                        onClick={() => setMode("login")}
                                        className="font-semibold text-app-green hover:text-app-orange transition-colors"
                                    >
                                        Sign in
                                    </button>
                                </>
                            )}
                        </p>
                    </div>

                    {/* Active Role Notice */}
                    {activeNonCustomerRole && (
                        <div className="mt-6 rounded-xl bg-white border border-app-border px-4 py-3 text-xs text-app-text-light flex items-center justify-between gap-3">
                            <span>
                                Signed in as{" "}
                                <strong className="text-app-green">
                                    {activeNonCustomerRole.label}
                                </strong>
                                . Signing in here will switch to a customer session.
                            </span>
                            <Link
                                to={activeNonCustomerRole.to}
                                className="font-semibold text-app-green hover:text-app-orange shrink-0"
                            >
                                Return
                            </Link>
                        </div>
                    )}

                    {/* Form */}
                    <form onSubmit={handleSubmit} className="mt-8 space-y-5">
                        {mode === "register" && (
                            <>
                                <div>
                                    <label className="block text-sm font-medium text-app-text mb-1.5">
                                        Full Name
                                    </label>
                                    <div className="relative">
                                        <UserIcon className="size-4 text-app-text-light absolute left-3.5 top-1/2 -translate-y-1/2" />
                                        <input
                                            type="text"
                                            value={name}
                                            onChange={(e) => setName(e.target.value)}
                                            placeholder="John Doe"
                                            className="w-full pl-10 pr-4 py-3 rounded-lg bg-white border border-app-border text-sm focus:border-app-green transition-colors"
                                        />
                                    </div>
                                </div>

                                <div>
                                    <label className="block text-sm font-medium text-app-text mb-1.5">
                                        Phone Number
                                    </label>
                                    <div className="relative">
                                        <PhoneIcon className="size-4 text-app-text-light absolute left-3.5 top-1/2 -translate-y-1/2" />
                                        <input
                                            type="tel"
                                            value={phone}
                                            onChange={(e) => setPhone(e.target.value)}
                                            placeholder="+1 (111) 123-4567"
                                            className="w-full pl-10 pr-4 py-3 rounded-lg bg-white border border-app-border text-sm focus:border-app-green transition-colors"
                                        />
                                    </div>
                                </div>
                            </>
                        )}

                        <div>
                            <label className="block text-sm font-medium text-app-text mb-1.5">
                                Email Address
                            </label>
                            <div className="relative">
                                <MailIcon className="size-4 text-app-text-light absolute left-3.5 top-1/2 -translate-y-1/2" />
                                <input
                                    type="email"
                                    value={email}
                                    onChange={(e) => setEmail(e.target.value)}
                                    placeholder="you@example.com"
                                    className="w-full pl-10 pr-4 py-3 rounded-lg bg-white border border-app-border text-sm focus:border-app-green transition-colors"
                                />
                            </div>
                        </div>

                        <div>
                            <label className="block text-sm font-medium text-app-text mb-1.5">
                                Password
                            </label>
                            <div className="relative">
                                <LockIcon className="size-4 text-app-text-light absolute left-3.5 top-1/2 -translate-y-1/2" />
                                <input
                                    type="password"
                                    value={password}
                                    onChange={(e) => setPassword(e.target.value)}
                                    placeholder="••••••••"
                                    className="w-full pl-10 pr-4 py-3 rounded-lg bg-white border border-app-border text-sm focus:border-app-green transition-colors"
                                />
                            </div>
                        </div>

                        <button
                            type="submit"
                            disabled={submitting}
                            className="w-full py-3 rounded-lg bg-app-green hover:bg-app-green-light text-white font-semibold text-sm transition-colors mt-2 disabled:opacity-60 cursor-pointer"
                        >
                            {submitting
                                ? "Please wait..."
                                : mode === "login"
                                  ? "Sign In"
                                  : "Create Account"}
                        </button>

                        <p className="text-xs text-center text-app-text-light pt-1 leading-relaxed">
                            By continuing, you agree to KisanKo&apos;s{" "}
                            <Link
                                to="/terms-of-service"
                                className="font-medium text-app-green hover:text-app-orange underline underline-offset-2 transition-colors"
                            >
                                Terms of Service
                            </Link>{" "}
                            and{" "}
                            <Link
                                to="/privacy-policy"
                                className="font-medium text-app-green hover:text-app-orange underline underline-offset-2 transition-colors"
                            >
                                Privacy Policy
                            </Link>
                            .
                        </p>
                    </form>
                </div>
            </div>
        </div>
    );
};

export default Login;
