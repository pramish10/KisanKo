import { Link } from "react-router-dom";
import { BikeIcon } from "lucide-react";
import { footerData } from "../assets/assets";
import { useAppContext } from "../context/AppContext";

const AUTH_ONLY_FOOTER_LINKS = new Set([
    "Track Order",
    "My Account",
    "Order History",
    "Addresses",
]);

const Footer = () => {
    const { user } = useAppContext();

    return (
        <footer className="bg-app-green text-white">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-10">
                    {/* Brand Column */}
                    <div className="space-y-4">
                        <Link to="/" className="flex items-center gap-2">
                            <BikeIcon className="size-5 text-white" />
                            <span className="text-lg font-bold tracking-tight">KisanKo</span>
                        </Link>
                        <p className="text-xs text-white/70 leading-relaxed max-w-xs">
                            {footerData.brand.description}
                        </p>
                        <div className="flex items-center gap-2.5 pt-1">
                            {footerData.brand.socials.map((social, idx) => {
                                const Icon = social.icon;
                                return (
                                    <a
                                        key={idx}
                                        href={social.link}
                                        className="size-8 rounded-md bg-white/10 hover:bg-app-orange flex-center transition-colors"
                                        aria-label="Social link"
                                    >
                                        <Icon className="size-3.5" />
                                    </a>
                                );
                            })}
                        </div>
                    </div>

                    {/* Link Sections */}
                    {footerData.sections.map((section) => {
                        const visibleLinks = section.links.filter(
                            (item) => user || !AUTH_ONLY_FOOTER_LINKS.has(item.label)
                        );

                        return (
                            <div key={section.title}>
                                <h3 className="text-xs font-semibold uppercase tracking-wider mb-4 text-white">
                                    {section.title}
                                </h3>
                                <ul className="space-y-2.5 text-xs text-white/70">
                                    {visibleLinks.map((item) => {
                                        const targetTo =
                                            item.label === "Order History"
                                                ? "/orders"
                                                : item.label === "My Account"
                                                  ? "/account"
                                                  : item.label === "Addresses"
                                                    ? "/account?section=addresses"
                                                    : "to" in item
                                                      ? item.to
                                                      : undefined;

                                        return (
                                            <li key={item.label}>
                                                {targetTo && targetTo !== "#" ? (
                                                    <Link
                                                        to={targetTo}
                                                        className="hover:text-white transition-colors"
                                                    >
                                                        {item.label}
                                                    </Link>
                                                ) : (
                                                    <a
                                                        href={"href" in item ? item.href : "#"}
                                                        className="hover:text-white transition-colors"
                                                    >
                                                        {item.label}
                                                    </a>
                                                )}
                                            </li>
                                        );
                                    })}
                                </ul>
                            </div>
                        );
                    })}

                    {/* Contact Column */}
                    <div>
                        <h3 className="text-xs font-semibold uppercase tracking-wider mb-4 text-white">
                            CONTACT US
                        </h3>
                        <ul className="space-y-2.5 text-xs text-white/70">
                            {footerData.contact.map((item, idx) => {
                                const Icon = item.icon;
                                return (
                                    <li key={idx} className="flex items-center gap-2.5">
                                        <Icon className="size-3.5 text-app-orange shrink-0" />
                                        <span>{item.text}</span>
                                    </li>
                                );
                            })}
                        </ul>
                    </div>
                </div>

                {/* Bottom Bar */}
                <div className="mt-12 pt-6 border-t border-white/15 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-white/55">
                    <p>© 2026 KisanKo. All rights reserved.</p>
                    <div className="flex items-center gap-6">
                        {footerData.bottom.links.map((link) => (
                            <a
                                key={link.label}
                                href={link.href}
                                className="hover:text-white transition-colors"
                            >
                                {link.label}
                            </a>
                        ))}
                    </div>
                </div>
            </div>
        </footer>
    );
};

export default Footer;
