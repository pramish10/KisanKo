import { useState } from "react";
import { MailIcon } from "lucide-react";
import toast from "react-hot-toast";

const NewsletterSection = () => {
    const [email, setEmail] = useState("");

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (!email.trim() || !email.includes("@")) {
            toast.error("Please enter a valid email address");
            return;
        }
        toast.success("Subscribed! Weekly fresh deals are on the way.");
        setEmail("");
    };

    return (
        <section className="bg-white border-t border-app-border py-16 px-4 text-center mt-8">
            <div className="max-w-xl mx-auto">
                <MailIcon className="size-7 text-app-orange mx-auto mb-3" />

                <h2 className="text-2xl sm:text-3xl font-bold text-app-green">
                    Subscribe to our Newsletter
                </h2>

                <p className="text-sm text-app-text-light mt-2 max-w-md mx-auto">
                    Get weekly updates on fresh produce, seasonal offers, and exclusive discounts
                    right to your inbox.
                </p>

                <form
                    onSubmit={handleSubmit}
                    className="mt-6 flex flex-col sm:flex-row items-center justify-center gap-2.5 max-w-md mx-auto"
                >
                    <input
                        type="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="Enter your email address"
                        className="w-full sm:flex-1 px-4 py-2.5 rounded-lg bg-white border border-app-border text-sm text-app-text placeholder:text-app-text-light focus:border-app-green transition-colors"
                    />
                    <button
                        type="submit"
                        className="w-full sm:w-auto px-6 py-2.5 rounded-lg bg-app-green hover:bg-app-green-light text-white text-sm font-semibold transition-colors shrink-0"
                    >
                        Subscribe
                    </button>
                </form>
            </div>
        </section>
    );
};

export default NewsletterSection;
