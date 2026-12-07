import { Link } from "react-router-dom";
import {
    FileTextIcon,
    TruckIcon,
    KeyRoundIcon,
    RefreshCcwIcon,
    ScaleIcon,
    ShieldCheckIcon,
    ArrowRightIcon,
    HelpCircleIcon,
} from "lucide-react";
import { contactInfo } from "../assets/assets";

const LAST_UPDATED = "December 7, 2026";

const highlights = [
    {
        icon: TruckIcon,
        title: "Transparent Delivery",
        desc: "Free delivery on orders NPR 500+; flat NPR 50 fee below NPR 500.",
    },
    {
        icon: KeyRoundIcon,
        title: "OTP-Verified Handoff",
        desc: "Every delivery uses a 6-digit OTP to confirm safe doorstep receipt.",
    },
    {
        icon: RefreshCcwIcon,
        title: "24-Hour Freshness Guarantee",
        desc: "Report damaged, spoiled, or missing groceries within 24 hours.",
    },
    {
        icon: ScaleIcon,
        title: "Clear & Fair Terms",
        desc: "Prices in NPR with 8% tax clearly itemized before you place an order.",
    },
];

const sections = [
    {
        id: "acceptance-of-terms",
        title: "1. Acceptance of Terms & Eligibility",
        content: [
            "Welcome to KisanKo. By accessing our website, creating an account, placing an order, or operating as a registered seller or delivery partner on KisanKo, you agree to be bound by these Terms of Service and our Privacy Policy.",
            "You must be at least 18 years old (or shopping with the permission and supervision of a parent or legal guardian) and legally capable of entering into binding agreements under the laws of Nepal to place orders on KisanKo.",
        ],
    },
    {
        id: "accounts-and-roles",
        title: "2. User Accounts & Platform Roles",
        content: [
            "KisanKo supports distinct account portals for Customers, Local Farmers/Sellers, Delivery Partners, and Administrators. When registering an account, you agree to:",
        ],
        bullets: [
            "Provide accurate, current, and complete contact and delivery details, including a reachable phone number.",
            "Keep your password confidential and refrain from sharing your account credentials with unauthorized parties.",
            "Promptly notify KisanKo support if you suspect unauthorized access to your account.",
            "Respect role boundaries — Seller, Delivery Partner, and Admin dashboards are restricted strictly to authorized personnel.",
        ],
    },
    {
        id: "products-and-pricing",
        title: "3. Products, Freshness & Pricing",
        content: [
            "We work closely with local farms and verified sellers to offer organic produce, dairy, bakery items, and everyday pantry staples. Because fresh agricultural goods vary naturally by harvest and season:",
        ],
        bullets: [
            "Currency: All product prices, discounts, delivery fees, and order totals are listed in Nepalese Rupees (NPR).",
            "Natural Variation: Fresh fruits, vegetables, and farm produce may vary slightly in appearance, shape, or weight from product photography.",
            "Stock & Availability: Product stock is updated dynamically; if an item becomes unavailable after you place an order, we will notify you and adjust or refund that item promptly.",
            "Flash Deals & Discounts: Promotional discounts and flash deals apply only while active and while stock lasts.",
        ],
    },
    {
        id: "orders-fees-and-taxes",
        title: "4. Orders, Delivery Fees & Taxes",
        content: [
            "Before confirming checkout, KisanKo displays a complete itemized summary of your order:",
        ],
        bullets: [
            "Free Delivery Threshold: Orders with a product subtotal of NPR 500 or above qualify for free delivery.",
            "Standard Delivery Fee: Orders below NPR 500 carry a flat delivery charge of NPR 50.",
            "Applicable Tax: An 8% tax charge is calculated on your order subtotal and displayed transparently on the checkout review screen.",
            "Order Confirmation: An order is considered placed once confirmed in our system and visible under My Orders.",
        ],
    },
    {
        id: "payments",
        title: "5. Payment Methods",
        content: [
            "KisanKo currently supports two convenient payment options:",
        ],
        bullets: [
            "Credit / Debit Card (Online): Processed securely via Stripe at checkout. Your order moves directly into fulfillment upon payment authorization.",
            "Cash on Delivery (COD): Pay the exact NPR order total directly to your KisanKo delivery partner upon delivery.",
            "Repeated refusal of confirmed Cash on Delivery orders without valid reason may result in COD restrictions or account suspension.",
        ],
    },
    {
        id: "delivery-and-otp",
        title: "6. Delivery, Live Tracking & OTP Verification",
        content: [
            "To ensure your groceries arrive safely at the right doorstep:",
        ],
        bullets: [
            "Accurate Addresses: Please verify your street address, landmarks, phone number, and map pin before submitting an order.",
            "6-Digit Delivery OTP: Every KisanKo order generates a unique 6-digit One-Time Password visible in your Order Tracking view. Please share this OTP with your delivery partner only when you have received your groceries.",
            "Live Tracking: Real-time delivery partner location updates are provided as a convenience while your order is Out for Delivery; arrival times are estimates and may be affected by weather or traffic.",
            "Failed Delivery Attempts: If the customer is unreachable at the provided phone number or address after reasonable attempts, the order may be cancelled.",
        ],
    },
    {
        id: "cancellations-and-refunds",
        title: "7. Cancellations, Freshness Guarantee & Refunds",
        content: [
            "We stand behind the freshness of every item delivered through KisanKo:",
        ],
        bullets: [
            "Order Cancellation: You may request cancellation before your order is packed or dispatched for delivery.",
            "Perishable Freshness Guarantee: If any produce or grocery item arrives damaged, spoiled, expired, or missing, please contact us within 24 hours of delivery with your Order ID and a brief photo.",
            "Refunds & Replacements: Approved claims for damaged or missing items will be resolved via a replacement delivery or refund to your original payment method (typically within 5–7 business days for card payments).",
            "Non-Returnable Items: Because fresh groceries are perishable, opened or consumed items without quality defects cannot be returned.",
        ],
    },
    {
        id: "seller-and-partner-terms",
        title: "8. Seller & Delivery Partner Responsibilities",
        content: [
            "Farmers, sellers, and delivery partners operating on KisanKo agree to maintain high hygiene, food safety, and service standards:",
        ],
        bullets: [
            "Sellers must provide honest product descriptions, accurate organic certifications/labels, fair pricing, and up-to-date stock counts.",
            "Delivery partners must handle groceries carefully, follow food-safe transport practices, update delivery statuses accurately, and verify the customer's Delivery OTP upon completion.",
            "KisanKo reserves the right to pause or deactivate seller listings or partner accounts that violate quality, safety, or customer-conduct policies.",
        ],
    },
    {
        id: "prohibited-use-and-ip",
        title: "9. Acceptable Use & Intellectual Property",
        content: [
            "You agree not to misuse the KisanKo platform, attempt to bypass authentication or pricing logic, scrape platform data without authorization, submit fraudulent orders, or harass sellers, riders, or support staff.",
            "All KisanKo branding, logos, interface designs, copy, and software code are the property of KisanKo or its licensors and may not be copied or redistributed without prior written consent.",
        ],
    },
    {
        id: "liability-and-law",
        title: "10. Limitation of Liability & Governing Law",
        content: [
            "To the fullest extent permitted by law, KisanKo provides the marketplace on an 'as-is' and 'as-available' basis and shall not be liable for indirect, incidental, or consequential damages arising from delivery delays beyond our reasonable control (such as extreme weather, road closures, or third-party payment outages).",
            "These Terms of Service are governed by and construed in accordance with the laws of Nepal. Any disputes arising from your use of KisanKo shall first be addressed amicably through our customer support team.",
        ],
    },
    {
        id: "changes-and-contact",
        title: "11. Changes to Terms & Contact Information",
        content: [
            "We may revise these Terms of Service from time to time to reflect new features, pricing adjustments, or legal requirements. Continued use of KisanKo after updates are posted constitutes acceptance of the revised Terms.",
            `Questions about these Terms? Contact us at ${contactInfo.email}, call ${contactInfo.phone}, or submit a message on our Contact Us page.`,
        ],
    },
];

const TermsOfService = () => {
    return (
        <div className="bg-app-cream min-h-screen">
            {/* Hero Header */}
            <section className="bg-app-green text-white">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-16">
                    <div className="max-w-3xl">
                        <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-white/10 border border-white/15 text-xs font-medium text-white/90 mb-5">
                            <FileTextIcon className="size-3.5 text-app-orange" />
                            Marketplace Agreement
                        </span>
                        <h1 className="font-serif text-3xl sm:text-5xl tracking-tight leading-tight">
                            Terms of Service
                        </h1>
                        <p className="text-sm sm:text-base text-white/80 mt-4 leading-relaxed max-w-2xl">
                            These terms outline the rules, rights, and responsibilities for
                            shopping, selling, and delivering fresh groceries on KisanKo —
                            written in plain language so you always know what to expect.
                        </p>
                        <p className="text-xs text-white/60 mt-5">
                            Last updated: <span className="text-white/90 font-medium">{LAST_UPDATED}</span>
                        </p>
                    </div>
                </div>
            </section>

            {/* Key Summary Highlights */}
            <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 -mt-6">
                <div className="bg-white rounded-2xl border border-app-border p-5 sm:p-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 shadow-xs">
                    {highlights.map((item) => {
                        const Icon = item.icon;
                        return (
                            <div key={item.title} className="flex items-start gap-3.5">
                                <div className="size-10 rounded-xl bg-app-cream flex-center text-app-green shrink-0">
                                    <Icon className="size-5" />
                                </div>
                                <div>
                                    <h2 className="text-sm font-semibold text-app-green">
                                        {item.title}
                                    </h2>
                                    <p className="text-xs text-app-text-light mt-0.5 leading-relaxed">
                                        {item.desc}
                                    </p>
                                </div>
                            </div>
                        );
                    })}
                </div>
            </section>

            {/* Main Content + Table of Contents */}
            <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
                    {/* Sticky Table of Contents */}
                    <aside className="lg:col-span-4 lg:sticky lg:top-24 space-y-5">
                        <div className="bg-white rounded-2xl border border-app-border p-5">
                            <h2 className="text-xs font-semibold uppercase tracking-wider text-app-text-light mb-3.5">
                                Sections
                            </h2>
                            <nav className="space-y-1">
                                {sections.map((sec) => (
                                    <a
                                        key={sec.id}
                                        href={`#${sec.id}`}
                                        className="block px-3 py-2 rounded-lg text-xs sm:text-sm text-app-text-light hover:text-app-green hover:bg-app-cream transition-colors"
                                    >
                                        {sec.title}
                                    </a>
                                ))}
                            </nav>
                        </div>

                        <div className="bg-app-green text-white rounded-2xl p-5 space-y-3">
                            <div className="flex items-center gap-2.5">
                                <HelpCircleIcon className="size-4 text-app-orange shrink-0" />
                                <h3 className="text-sm font-semibold">Need Clarification?</h3>
                            </div>
                            <p className="text-xs text-white/75 leading-relaxed">
                                Have questions about an order, refund eligibility, or partnering
                                with KisanKo as a seller or rider?
                            </p>
                            <Link
                                to="/contact"
                                className="inline-flex items-center justify-center gap-1.5 w-full px-4 py-2.5 rounded-lg bg-app-orange hover:bg-app-orange-dark text-xs font-semibold text-white transition-colors"
                            >
                                Contact Us
                                <ArrowRightIcon className="size-3.5" />
                            </Link>
                        </div>
                    </aside>

                    {/* Terms Body */}
                    <div className="lg:col-span-8 space-y-6">
                        <div className="bg-white rounded-2xl border border-app-border divide-y divide-app-border">
                            {sections.map((sec) => (
                                <article
                                    key={sec.id}
                                    id={sec.id}
                                    className="p-6 sm:p-8 scroll-mt-24"
                                >
                                    <h2 className="text-lg sm:text-xl font-bold text-app-green">
                                        {sec.title}
                                    </h2>
                                    <div className="mt-3 space-y-3 text-sm text-app-text-light leading-relaxed">
                                        {sec.content.map((para, index) => (
                                            <p key={index}>{para}</p>
                                        ))}
                                    </div>
                                    {sec.bullets && (
                                        <ul className="mt-4 space-y-2.5">
                                            {sec.bullets.map((bullet, index) => {
                                                const [lead, ...rest] = bullet.split(": ");
                                                return (
                                                    <li
                                                        key={index}
                                                        className="flex items-start gap-2.5 text-sm text-app-text-light leading-relaxed"
                                                    >
                                                        <span className="size-1.5 rounded-full bg-app-orange mt-2 shrink-0" />
                                                        <span>
                                                            {rest.length > 0 ? (
                                                                <>
                                                                    <strong className="font-semibold text-app-text">
                                                                        {lead}:
                                                                    </strong>{" "}
                                                                    {rest.join(": ")}
                                                                </>
                                                            ) : (
                                                                bullet
                                                            )}
                                                        </span>
                                                    </li>
                                                );
                                            })}
                                        </ul>
                                    )}
                                </article>
                            ))}
                        </div>

                        {/* Cross-navigation Card */}
                        <div className="bg-white rounded-2xl border border-app-border p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                            <div className="flex items-center gap-3.5">
                                <div className="size-10 rounded-xl bg-app-cream flex-center text-app-green shrink-0">
                                    <ShieldCheckIcon className="size-5" />
                                </div>
                                <div>
                                    <h3 className="text-sm font-bold text-app-green">
                                        Read our Privacy Policy
                                    </h3>
                                    <p className="text-xs text-app-text-light mt-0.5">
                                        Understand how KisanKo collects, protects, and uses your
                                        account and delivery data.
                                    </p>
                                </div>
                            </div>
                            <Link
                                to="/privacy-policy"
                                className="inline-flex items-center justify-center gap-1.5 px-5 py-2.5 rounded-lg bg-app-green hover:bg-app-green-light text-white text-xs font-semibold transition-colors shrink-0"
                            >
                                Privacy Policy
                                <ArrowRightIcon className="size-3.5" />
                            </Link>
                        </div>
                    </div>
                </div>
            </section>
        </div>
    );
};

export default TermsOfService;
