import { useState } from "react";
import { Link } from "react-router-dom";
import {
    MailIcon,
    PhoneIcon,
    MapPinIcon,
    ClockIcon,
    SendIcon,
    CheckCircle2Icon,
    ChevronDownIcon,
    MessageSquareIcon,
    StoreIcon,
    BikeIcon,
    ShieldCheckIcon,
    PackageIcon,
    ArrowRightIcon,
} from "lucide-react";
import toast from "react-hot-toast";
import { contactInfo } from "../assets/assets";
import { useAppContext } from "../context/AppContext";

const TOPICS = [
    "Order & Delivery Issue",
    "Product Quality / Freshness",
    "Payments & Refunds",
    "Become a Farmer / Seller",
    "Delivery Partner Inquiry",
    "Privacy or Legal Question",
    "General Inquiry",
];

const FAQS = [
    {
        q: "How does free delivery work on KisanKo?",
        a: "All orders with a product subtotal of NPR 500 or more automatically qualify for free doorstep delivery. Orders below NPR 500 carry a flat NPR 50 delivery fee.",
    },
    {
        q: "Why do I receive a 6-digit Delivery OTP for my order?",
        a: "Every KisanKo order includes a unique 6-digit OTP shown on your Order Tracking page. Share this code with your delivery partner only after receiving your groceries so we can verify safe handoff.",
    },
    {
        q: "What if an item arrives damaged, spoiled, or missing?",
        a: "We stand behind our 24-hour Freshness Guarantee. Reach out via this Contact form with your Order ID within 24 hours of delivery, and our support team will arrange a quick replacement or refund.",
    },
    {
        q: "What payment methods are accepted?",
        a: "You can pay securely online with a Credit or Debit Card (powered by Stripe) or choose Cash on Delivery (COD) and pay in NPR when your groceries arrive.",
    },
    {
        q: "How can local farmers or grocery sellers partner with KisanKo?",
        a: "Select 'Become a Farmer / Seller' in the contact form above with details about your farm or store and location. Our onboarding team will get back to you within 1–2 business days.",
    },
];

const ContactUs = () => {
    const { user } = useAppContext();

    const [nameInput, setNameInput] = useState<string | null>(null);
    const [emailInput, setEmailInput] = useState<string | null>(null);
    const [phoneInput, setPhoneInput] = useState<string | null>(null);
    const [topic, setTopic] = useState(TOPICS[0]);
    const [orderId, setOrderId] = useState("");
    const [message, setMessage] = useState("");
    const [submitting, setSubmitting] = useState(false);
    const [submittedRef, setSubmittedRef] = useState<string | null>(null);
    const [openFaq, setOpenFaq] = useState<number | null>(0);

    const name = nameInput ?? user?.name ?? "";
    const email = emailInput ?? user?.email ?? "";
    const phone = phoneInput ?? user?.phone ?? "";

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();

        if (!name.trim()) {
            toast.error("Please enter your full name");
            return;
        }
        if (!email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
            toast.error("Please enter a valid email address");
            return;
        }
        if (message.trim().length < 10) {
            toast.error("Please enter a message of at least 10 characters");
            return;
        }

        setSubmitting(true);
        setTimeout(() => {
            const ticketCode = `KK-${Math.floor(100000 + Math.random() * 900000)}`;
            setSubmittedRef(ticketCode);
            setSubmitting(false);
            toast.success("Message received! Our support team will reply shortly.");
        }, 450);
    };

    const handleReset = () => {
        setSubmittedRef(null);
        setOrderId("");
        setMessage("");
    };

    return (
        <div className="bg-app-cream min-h-screen">
            {/* Hero Header */}
            <section className="bg-app-green text-white">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-16">
                    <div className="max-w-3xl">
                        <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-white/10 border border-white/15 text-xs font-medium text-white/90 mb-5">
                            <MessageSquareIcon className="size-3.5 text-app-orange" />
                            Typical reply within 2–4 hours
                        </span>
                        <h1 className="font-serif text-3xl sm:text-5xl tracking-tight leading-tight">
                            Contact KisanKo
                        </h1>
                        <p className="text-sm sm:text-base text-white/80 mt-4 leading-relaxed max-w-2xl">
                            Have a question about an order, freshness guarantee, or partnering
                            with us as a local farm or delivery rider? Our Kathmandu support
                            team is happy to help.
                        </p>
                    </div>
                </div>
            </section>

            {/* Quick Contact Info Cards */}
            <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 -mt-6">
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                    <div className="bg-white rounded-2xl border border-app-border p-5 shadow-xs flex items-start gap-3.5">
                        <div className="size-10 rounded-xl bg-app-cream flex-center text-app-green shrink-0">
                            <MapPinIcon className="size-5 text-app-orange" />
                        </div>
                        <div className="min-w-0">
                            <h2 className="text-sm font-semibold text-app-green">Visit Our Hub</h2>
                            <p className="text-xs text-app-text-light mt-1 leading-relaxed">
                                {contactInfo.address}
                            </p>
                        </div>
                    </div>

                    <a
                        href={contactInfo.phoneHref}
                        className="bg-white rounded-2xl border border-app-border hover:border-app-green/40 p-5 shadow-xs flex items-start gap-3.5 transition-colors"
                    >
                        <div className="size-10 rounded-xl bg-app-cream flex-center text-app-green shrink-0">
                            <PhoneIcon className="size-5 text-app-orange" />
                        </div>
                        <div className="min-w-0">
                            <h2 className="text-sm font-semibold text-app-green">Call Support</h2>
                            <p className="text-xs font-medium text-app-text mt-1">
                                {contactInfo.phone}
                            </p>
                            <p className="text-[11px] text-app-text-light mt-0.5">
                                Order &amp; delivery assistance
                            </p>
                        </div>
                    </a>

                    <a
                        href={contactInfo.emailHref}
                        className="bg-white rounded-2xl border border-app-border hover:border-app-green/40 p-5 shadow-xs flex items-start gap-3.5 transition-colors"
                    >
                        <div className="size-10 rounded-xl bg-app-cream flex-center text-app-green shrink-0">
                            <MailIcon className="size-5 text-app-orange" />
                        </div>
                        <div className="min-w-0">
                            <h2 className="text-sm font-semibold text-app-green">Email Us</h2>
                            <p className="text-xs font-medium text-app-text mt-1 truncate">
                                {contactInfo.email}
                            </p>
                            <p className="text-[11px] text-app-text-light mt-0.5">
                                24/7 inbox monitoring
                            </p>
                        </div>
                    </a>

                    <div className="bg-white rounded-2xl border border-app-border p-5 shadow-xs flex items-start gap-3.5">
                        <div className="size-10 rounded-xl bg-app-cream flex-center text-app-green shrink-0">
                            <ClockIcon className="size-5 text-app-orange" />
                        </div>
                        <div className="min-w-0">
                            <h2 className="text-sm font-semibold text-app-green">Support Hours</h2>
                            <p className="text-xs text-app-text-light mt-1">
                                {contactInfo.hoursWeekday}
                            </p>
                            <p className="text-xs text-app-text-light mt-0.5">
                                {contactInfo.hoursWeekend}
                            </p>
                        </div>
                    </div>
                </div>
            </section>

            {/* Main Contact Form + Help Sidebar */}
            <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
                    {/* Contact Form */}
                    <div className="lg:col-span-7 bg-white rounded-2xl border border-app-border p-6 sm:p-8">
                        {submittedRef ? (
                            <div className="py-10 text-center max-w-md mx-auto animate-fade-in">
                                <div className="size-14 rounded-2xl bg-green-50 text-app-success flex-center mx-auto mb-4">
                                    <CheckCircle2Icon className="size-8" />
                                </div>
                                <h2 className="text-2xl font-bold text-app-green">
                                    Thank you for reaching out!
                                </h2>
                                <p className="text-sm text-app-text-light mt-2 leading-relaxed">
                                    We&apos;ve logged your inquiry under reference{" "}
                                    <span className="font-semibold text-app-green">
                                        {submittedRef}
                                    </span>{" "}
                                    and will respond to{" "}
                                    <span className="font-medium text-app-text">{email}</span> as
                                    soon as possible.
                                </p>
                                <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
                                    <button
                                        type="button"
                                        onClick={handleReset}
                                        className="px-5 py-2.5 rounded-lg bg-app-green hover:bg-app-green-light text-white text-sm font-semibold transition-colors"
                                    >
                                        Send Another Message
                                    </button>
                                    <Link
                                        to="/products"
                                        className="px-5 py-2.5 rounded-lg bg-app-cream hover:bg-app-cream-dark text-app-green text-sm font-semibold transition-colors"
                                    >
                                        Continue Shopping
                                    </Link>
                                </div>
                            </div>
                        ) : (
                            <>
                                <div>
                                    <h2 className="text-xl sm:text-2xl font-bold text-app-green">
                                        Send Us a Message
                                    </h2>
                                    <p className="text-sm text-app-text-light mt-1">
                                        Fill out the form below and the right team member will get
                                        back to you shortly.
                                    </p>
                                </div>

                                <form onSubmit={handleSubmit} className="mt-6 space-y-5">
                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                        <div>
                                            <label
                                                htmlFor="contact-name"
                                                className="block text-sm font-medium text-app-text mb-1.5"
                                            >
                                                Full Name <span className="text-app-orange">*</span>
                                            </label>
                                            <input
                                                id="contact-name"
                                                type="text"
                                                value={name}
                                                onChange={(e) => setNameInput(e.target.value)}
                                                placeholder="Aarav Sharma"
                                                className="w-full px-4 py-2.5 rounded-lg bg-app-cream/50 border border-app-border text-sm text-app-text focus:bg-white focus:border-app-green transition-colors"
                                                required
                                            />
                                        </div>

                                        <div>
                                            <label
                                                htmlFor="contact-email"
                                                className="block text-sm font-medium text-app-text mb-1.5"
                                            >
                                                Email Address{" "}
                                                <span className="text-app-orange">*</span>
                                            </label>
                                            <input
                                                id="contact-email"
                                                type="email"
                                                value={email}
                                                onChange={(e) => setEmailInput(e.target.value)}
                                                placeholder="you@example.com"
                                                className="w-full px-4 py-2.5 rounded-lg bg-app-cream/50 border border-app-border text-sm text-app-text focus:bg-white focus:border-app-green transition-colors"
                                                required
                                            />
                                        </div>
                                    </div>

                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                        <div>
                                            <label
                                                htmlFor="contact-phone"
                                                className="block text-sm font-medium text-app-text mb-1.5"
                                            >
                                                Phone Number{" "}
                                                <span className="text-xs text-app-text-light font-normal">
                                                    (Optional)
                                                </span>
                                            </label>
                                            <input
                                                id="contact-phone"
                                                type="tel"
                                                value={phone}
                                                onChange={(e) => setPhoneInput(e.target.value)}
                                                placeholder="+977 980-0000000"
                                                className="w-full px-4 py-2.5 rounded-lg bg-app-cream/50 border border-app-border text-sm text-app-text focus:bg-white focus:border-app-green transition-colors"
                                            />
                                        </div>

                                        <div>
                                            <label
                                                htmlFor="contact-topic"
                                                className="block text-sm font-medium text-app-text mb-1.5"
                                            >
                                                Topic
                                            </label>
                                            <select
                                                id="contact-topic"
                                                value={topic}
                                                onChange={(e) => setTopic(e.target.value)}
                                                className="w-full px-4 py-2.5 rounded-lg bg-app-cream/50 border border-app-border text-sm text-app-text focus:bg-white focus:border-app-green outline-none transition-colors"
                                            >
                                                {TOPICS.map((item) => (
                                                    <option key={item} value={item}>
                                                        {item}
                                                    </option>
                                                ))}
                                            </select>
                                        </div>
                                    </div>

                                    <div>
                                        <label
                                            htmlFor="contact-order"
                                            className="block text-sm font-medium text-app-text mb-1.5"
                                        >
                                            Order ID{" "}
                                            <span className="text-xs text-app-text-light font-normal">
                                                (Optional — helps us resolve order issues faster)
                                            </span>
                                        </label>
                                        <input
                                            id="contact-order"
                                            type="text"
                                            value={orderId}
                                            onChange={(e) => setOrderId(e.target.value)}
                                            placeholder="e.g., #69d36661..."
                                            className="w-full px-4 py-2.5 rounded-lg bg-app-cream/50 border border-app-border text-sm text-app-text focus:bg-white focus:border-app-green transition-colors"
                                        />
                                    </div>

                                    <div>
                                        <div className="flex items-center justify-between mb-1.5">
                                            <label
                                                htmlFor="contact-message"
                                                className="block text-sm font-medium text-app-text"
                                            >
                                                How can we help?{" "}
                                                <span className="text-app-orange">*</span>
                                            </label>
                                            <span className="text-[11px] text-app-text-light">
                                                {message.length}/1000
                                            </span>
                                        </div>
                                        <textarea
                                            id="contact-message"
                                            rows={5}
                                            maxLength={1000}
                                            value={message}
                                            onChange={(e) => setMessage(e.target.value)}
                                            placeholder="Share details about your order, product feedback, or partnership inquiry..."
                                            className="w-full px-4 py-3 rounded-lg bg-app-cream/50 border border-app-border text-sm text-app-text focus:bg-white focus:border-app-green outline-none resize-none transition-colors"
                                            required
                                        />
                                    </div>

                                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-1">
                                        <p className="text-xs text-app-text-light">
                                            Protected under our{" "}
                                            <Link
                                                to="/privacy-policy"
                                                className="font-medium text-app-green hover:text-app-orange underline underline-offset-2"
                                            >
                                                Privacy Policy
                                            </Link>
                                            .
                                        </p>
                                        <button
                                            type="submit"
                                            disabled={submitting}
                                            className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-lg bg-app-green hover:bg-app-green-light text-white text-sm font-semibold transition-colors disabled:opacity-60"
                                        >
                                            <SendIcon className="size-4" />
                                            {submitting ? "Sending..." : "Send Message"}
                                        </button>
                                    </div>
                                </form>
                            </>
                        )}
                    </div>

                    {/* Right Sidebar: Dedicated Desks & Quick Self-Service */}
                    <div className="lg:col-span-5 space-y-5">
                        <div className="bg-white rounded-2xl border border-app-border p-6 space-y-4">
                            <h2 className="text-base font-bold text-app-green">
                                Dedicated Support Desks
                            </h2>

                            <div className="space-y-3.5">
                                <div className="flex items-start gap-3 p-3.5 rounded-xl bg-app-cream/65">
                                    <StoreIcon className="size-5 text-app-green shrink-0 mt-0.5" />
                                    <div>
                                        <h3 className="text-sm font-semibold text-app-green">
                                            Farmers &amp; Sellers
                                        </h3>
                                        <p className="text-xs text-app-text-light mt-0.5 leading-relaxed">
                                            List your organic produce and farm goods on KisanKo or
                                            manage your seller portal.
                                        </p>
                                        <Link
                                            to="/seller"
                                            className="inline-flex items-center gap-1 text-xs font-semibold text-app-orange hover:text-app-green mt-1.5 transition-colors"
                                        >
                                            Go to Seller Portal
                                            <ArrowRightIcon className="size-3" />
                                        </Link>
                                    </div>
                                </div>

                                <div className="flex items-start gap-3 p-3.5 rounded-xl bg-app-cream/65">
                                    <BikeIcon className="size-5 text-app-green shrink-0 mt-0.5" />
                                    <div>
                                        <h3 className="text-sm font-semibold text-app-green">
                                            Delivery Partners
                                        </h3>
                                        <p className="text-xs text-app-text-light mt-0.5 leading-relaxed">
                                            Questions about active routes, OTP verification, or
                                            joining our delivery fleet.
                                        </p>
                                        <Link
                                            to="/delivery"
                                            className="inline-flex items-center gap-1 text-xs font-semibold text-app-orange hover:text-app-green mt-1.5 transition-colors"
                                        >
                                            Go to Delivery Portal
                                            <ArrowRightIcon className="size-3" />
                                        </Link>
                                    </div>
                                </div>

                                <div className="flex items-start gap-3 p-3.5 rounded-xl bg-app-cream/65">
                                    <ShieldCheckIcon className="size-5 text-app-green shrink-0 mt-0.5" />
                                    <div>
                                        <h3 className="text-sm font-semibold text-app-green">
                                            Privacy &amp; Legal
                                        </h3>
                                        <p className="text-xs text-app-text-light mt-0.5 leading-relaxed">
                                            Data requests or legal inquiries can be sent directly to{" "}
                                            <a
                                                href={`mailto:${contactInfo.privacyEmail}`}
                                                className="font-medium text-app-green hover:text-app-orange underline underline-offset-2"
                                            >
                                                {contactInfo.privacyEmail}
                                            </a>
                                            .
                                        </p>
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* Quick Self-Service Banner */}
                        <div className="bg-app-green text-white rounded-2xl p-6 space-y-3">
                            <div className="flex items-center gap-2.5">
                                <PackageIcon className="size-5 text-app-orange shrink-0" />
                                <h3 className="text-sm font-semibold">
                                    Checking on an Active Order?
                                </h3>
                            </div>
                            <p className="text-xs text-white/75 leading-relaxed">
                                View real-time delivery status, live rider map tracking, and your
                                6-digit Delivery OTP directly from My Orders.
                            </p>
                            <div className="pt-1 flex flex-wrap gap-2.5">
                                <Link
                                    to={user ? "/orders" : "/login"}
                                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-app-orange hover:bg-app-orange-dark text-white text-xs font-semibold transition-colors"
                                >
                                    {user ? "Track My Orders" : "Sign In to Track"}
                                    <ArrowRightIcon className="size-3.5" />
                                </Link>
                                <Link
                                    to="/terms-of-service"
                                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-white/10 hover:bg-white/20 text-white text-xs font-medium transition-colors"
                                >
                                    Refund Policy
                                </Link>
                            </div>
                        </div>
                    </div>
                </div>

                {/* FAQ Section */}
                <div className="mt-12 bg-white rounded-2xl border border-app-border p-6 sm:p-8">
                    <div className="max-w-2xl">
                        <h2 className="text-xl sm:text-2xl font-bold text-app-green">
                            Frequently Asked Questions
                        </h2>
                        <p className="text-sm text-app-text-light mt-1">
                            Quick answers to the most common questions about ordering on KisanKo.
                        </p>
                    </div>

                    <div className="mt-6 divide-y divide-app-border">
                        {FAQS.map((faq, idx) => {
                            const isOpen = openFaq === idx;
                            return (
                                <div key={faq.q} className="py-4 first:pt-0 last:pb-0">
                                    <button
                                        type="button"
                                        onClick={() => setOpenFaq(isOpen ? null : idx)}
                                        className="w-full flex items-center justify-between gap-4 text-left"
                                        aria-expanded={isOpen}
                                    >
                                        <span className="text-sm sm:text-base font-semibold text-app-green">
                                            {faq.q}
                                        </span>
                                        <ChevronDownIcon
                                            className={`size-4 text-app-text-light shrink-0 transition-transform ${
                                                isOpen ? "rotate-180 text-app-orange" : ""
                                            }`}
                                        />
                                    </button>
                                    {isOpen && (
                                        <p className="mt-2.5 text-sm text-app-text-light leading-relaxed pr-6 animate-fade-in">
                                            {faq.a}
                                        </p>
                                    )}
                                </div>
                            );
                        })}
                    </div>
                </div>
            </section>
        </div>
    );
};

export default ContactUs;
