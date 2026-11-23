import HeroSection from "../components/home/HeroSection";
import CategoriesSection from "../components/home/CategoriesSection";
import FeaturedProducts from "../components/home/FeaturedProducts";
import AppPromoBanner from "../components/home/AppPromoBanner";
import NewsletterSection from "../components/home/NewsletterSection";

const Home = () => {
    return (
        <div className="animate-fade-in">
            <HeroSection />
            <CategoriesSection />
            <FeaturedProducts />
            <AppPromoBanner />
            <NewsletterSection />
        </div>
    );
};

export default Home;
