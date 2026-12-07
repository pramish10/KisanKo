import { Link } from "react-router-dom";
import {
    ShieldCheckIcon,
    LockIcon,
    MapPinIcon,
    CreditCardIcon,
    UserCheckIcon,
    MailIcon,
    ArrowRightIcon,
    FileTextIcon,
} from "lucide-react";
import { contactInfo } from "../assets/assets";

const LAST_UPDATED = "December 7, 2026";

const highlights = [
    {
        icon: LockIcon,
        title: "Encrypted & Protected",
        desc: "Passwords are hashed and sessions use secure HTTP-only cookies.",
    },
    {
        icon: CreditCardIcon,
        title: "Safe Payments",
        desc: "Card details are handled by Stripe — never stored on KisanKo servers.",
    },
    {
        icon: MapPinIcon,
        title: "Delivery-Only GPS",
        desc: "Location pins are used strictly to route and track your grocery orders.",
    },
    {
        icon: UserCheckIcon,
        title: "Never Sold",
        desc: "We never sell or rent your personal data to third-party advertisers.",
    },
];

const sections = [
    {
        id: "information-we-collect",
        title: "1. Information We Collect",
        content: [
            "When you create an account, place an order, or partner with KisanKo as a farmer, seller, or delivery partner, we collect only the information needed to deliver fresh groceries reliably:",
        ],
        bullets: [
            "Account & Profile Details: Your full name, email address, phone number, and encrypted password.",
            "Delivery Addresses & Coordinates: Saved street addresses, city, postal code, and optional map pin coordinates (latitude and longitude) so delivery partners can locate your doorstep accurately.",
            "Order & Transaction History: Items purchased, quantities, subtotals, NPR delivery fees, applicable taxes, payment method (Card or Cash on Delivery), and order status timelines.",
            "Seller & Delivery Partner Information: Store details, product listings, stock updates, vehicle type, and active delivery status for partnered accounts.",
            "Technical & Session Data: Essential browser session cookies and basic device diagnostics used to keep you signed in and maintain site reliability.",
        ],
    },
    {
        id: "how-we-use-information",
        title: "2. How We Use Your Information",
        content: [
            "We use the information we collect to operate, personalize, and improve the KisanKo marketplace:",
        ],
        bullets: [
            "Process, pack, dispatch, and deliver your grocery orders from local farms and verified sellers.",
            "Calculate accurate order totals, including free delivery eligibility on orders of NPR 500 or more and applicable 8% tax.",
            "Generate a unique 6-digit Delivery OTP for every order to confirm safe handoff at your doorstep.",
            "Provide live order status updates and real-time delivery map tracking while your order is out for delivery.",
            "Respond to customer support requests, resolve quality or refund issues, and prevent fraudulent activity.",
            "Send seasonal offers or fresh-produce updates if you subscribe to our newsletter (you may opt out at any time).",
        ],
    },
    {
        id: "payments-and-third-parties",
        title: "3. Payments & Trusted Third-Party Services",
        content: [
            "To provide a fast and dependable shopping experience, KisanKo integrates with trusted infrastructure providers that process specific data on our behalf:",
        ],
        bullets: [
            "Stripe (Online Card Payments): When you choose Credit/Debit Card at checkout, your payment is processed directly through Stripe's PCI-DSS compliant checkout. KisanKo does not store your full card number or CVV.",
            "Cash on Delivery (COD): For COD orders, we share only the payable NPR total and delivery address with your assigned delivery partner.",
            "OpenStreetMap & Leaflet: Used to display delivery location pins and live delivery progress on maps.",
            "Cloudinary: Used to host and optimize product imagery uploaded by KisanKo sellers.",
        ],
    },
    {
        id: "location-and-tracking",
        title: "4. Location Data & Live Delivery Tracking",
        content: [
            "If you use our map pin picker or browser geolocation when saving an address, we store those coordinates with your address book so riders can navigate to your home quickly. You can edit or delete any saved address at any time from your Account Settings.",
            "For delivery partners, live GPS coordinates are transmitted only during active deliveries so customers can track their groceries on the Order Tracking page. Tracking stops automatically once an order is marked Delivered or Cancelled.",
        ],
    },
    {
        id: "cookies-and-security",
        title: "5. Cookies, Authentication & Data Security",
        content: [
            "KisanKo uses secure, HTTP-only authentication cookies to keep your Customer, Seller, Delivery Partner, or Admin session signed in safely across page reloads. We do not use invasive cross-site advertising trackers.",
            "We protect your data using industry-standard safeguards including bcrypt password hashing, encrypted HTTPS transport, role-based access controls, and strict server-side authorization checks.",
        ],
    },
    {
        id: "data-sharing",
        title: "6. When We Share Your Information",
        content: [
            "We do not sell your personal information. We share limited order information only when necessary to complete your request:",
        ],
        bullets: [
            "With Sellers & Local Farms: Order items and quantities needed to prepare and pack fresh produce.",
            "With Assigned Delivery Partners: Your name, phone number, delivery address, map pin, and Cash on Delivery amount (if applicable) so they can complete delivery and verify your OTP.",
            "Legal Compliance: When required by applicable laws of Nepal, court orders, or to protect the safety and rights of KisanKo users.",
        ],
    },
    {
        id: "your-rights",
        title: "7. Your Privacy Rights & Choices",
        content: [
            "You remain in control of your personal information on KisanKo:",
        ],
        bullets: [
            "Access & Update: Review or update your profile details, phone number, and saved addresses anytime via Account Settings.",
            "Delete Saved Addresses: Remove any delivery address or location pin from your account immediately.",
            "Marketing Preferences: Unsubscribe from promotional or newsletter emails at any time.",
            "Account Deletion & Data Requests: Contact our privacy team to request a copy of your account data or permanent deletion of your account (subject to retaining basic transaction records required for accounting and tax compliance).",
        ],
    },
    {
        id: "retention-and-children",
        title: "8. Data Retention & Children's Privacy",
        content: [
            "We retain your account information for as long as your account remains active or as needed to provide services, resolve disputes, and fulfill legal obligations. Order history is retained so you can review past purchases and receive support.",
            "KisanKo is intended for individuals aged 18 and older (or minors shopping with parental supervision). We do not knowingly collect personal data from children under 16.",
        ],
    },
    {
        id: "updates-and-contact",
        title: "9. Changes to This Policy & Contacting Us",
        content: [
            "We may update this Privacy Policy periodically as we add new features or as regulations evolve. Whenever we make material changes, we will update the 'Last Updated' date at the top of this page.",
            `If you have questions, concerns, or data requests regarding this Privacy Policy, please email our privacy team at ${contactInfo.privacyEmail} or reach out through our Contact Us page.`,
        ],
    },
];

const PrivacyPolicy = () => {
    return (
        <div className="bg-app-cream min-h-screen">
            {/* Hero Header */}
            <section className="bg-app-green text-white">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-16">
                    <div className="max-w-3xl">
                        <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-white/10 border border-white/15 text-xs font-medium text-white/90 mb-5">
                            <ShieldCheckIcon className="size-3.5 text-app-orange" />
                            Your Privacy Matters
                        </span>
                        <h1 className="font-serif text-3xl sm:text-5xl tracking-tight leading-tight">
                            Privacy Policy
                        </h1>
                        <p className="text-sm sm:text-base text-white/80 mt-4 leading-relaxed max-w-2xl">
                            At KisanKo, we are committed to protecting the personal data of our
                            customers, local farmers, sellers, and delivery partners. Here is a
                            clear explanation of what we collect, why we collect it, and how we
                            keep it safe.
                        </p>
                        <p className="text-xs text-white/60 mt-5">
                            Last updated: <span className="text-white/90 font-medium">{LAST_UPDATED}</span>
                        </p>
                    </div>
                </div>
            </section>

            {/* Key Privacy Highlights */}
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
                                On This Page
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
                                <MailIcon className="size-4 text-app-orange shrink-0" />
                                <h3 className="text-sm font-semibold">Privacy Questions?</h3>
                            </div>
                            <p className="text-xs text-white/75 leading-relaxed">
                                Need a copy of your data, want to delete your account, or have a
                                question about how KisanKo handles privacy?
                            </p>
                            <div className="pt-1 flex flex-col gap-2">
                                <a
                                    href={`mailto:${contactInfo.privacyEmail}`}
                                    className="text-xs font-medium text-app-orange hover:text-white transition-colors"
                                >
                                    {contactInfo.privacyEmail}
                                </a>
                                <Link
                                    to="/contact"
                                    className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-lg bg-white/10 hover:bg-white/20 text-xs font-semibold text-white transition-colors"
                                >
                                    Contact Support
                                    <ArrowRightIcon className="size-3.5" />
                                </Link>
                            </div>
                        </div>
                    </aside>

                    {/* Policy Body */}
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
                                    <FileTextIcon className="size-5" />
                                </div>
                                <div>
                                    <h3 className="text-sm font-bold text-app-green">
                                        Also review our Terms of Service
                                    </h3>
                                    <p className="text-xs text-app-text-light mt-0.5">
                                        Learn about KisanKo orders, NPR delivery fees, OTP handoff,
                                        and freshness guarantees.
                                    </p>
                                </div>
                            </div>
                            <Link
                                to="/terms-of-service"
                                className="inline-flex items-center justify-center gap-1.5 px-5 py-2.5 rounded-lg bg-app-green hover:bg-app-green-light text-white text-xs font-semibold transition-colors shrink-0"
                            >
                                Read Terms
                                <ArrowRightIcon className="size-3.5" />
                            </Link>
                        </div>
                    </div>
                </div>
            </section>
        </div>
    );
};

export default PrivacyPolicy;
