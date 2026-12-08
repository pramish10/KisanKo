import { Toaster } from "react-hot-toast";
import { Navigate, Route, Routes } from "react-router-dom";
import AppLayout from "./pages/AppLayout";
import Home from "./pages/Home";
import Login from "./pages/Login";
import Products from "./pages/Products";
import ProductPage from "./pages/ProductPage";
import FlashDeals from "./pages/FlashDeals";
import SearchResults from "./pages/SearchResults";
import MyOrders from "./pages/MyOrders";
import OrderTracking from "./pages/OrderTracking";
import Checkout from "./pages/Checkout";
import AccountSettings from "./pages/AccountSettings";
import PrivacyPolicy from "./pages/PrivacyPolicy";
import TermsOfService from "./pages/TermsOfService";
import ContactUs from "./pages/ContactUs";
import SellerLayout from "./pages/seller/SellerLayout";
import SellerDashboard from "./pages/seller/SellerDashboard";
import SellerProducts from "./pages/seller/SellerProducts";
import SellerProductForm from "./pages/seller/SellerProductForm";
import SellerOrders from "./pages/seller/SellerOrders";
import SellerAccountSettings from "./pages/seller/SellerAccountSettings";
import SellerLogin from "./components/seller/SellerLogin";
import DeliveryLogin from "./pages/delivery/DeliveryLogin";
import DeliveryLayout from "./pages/delivery/DeliveryLayout";
import DeliveryDashboard from "./pages/delivery/DeliveryDashboard";
import DeliveryAccountSettings from "./pages/delivery/DeliveryAccountSettings";
import AdminLogin from "./pages/admin/AdminLogin";
import AdminLayout from "./pages/admin/AdminLayout";
import AdminDashboard from "./pages/admin/AdminDashboard";
import AdminLiveMap from "./pages/admin/AdminLiveMap";
import AdminOrders from "./pages/admin/AdminOrders";
import AdminUsers from "./pages/admin/AdminUsers";
import AdminSellers from "./pages/admin/AdminSellers";
import AdminDeliveryPartners from "./pages/admin/AdminDeliveryPartners";
import Loading from "./components/Loading";
import { useAppContext } from "./context/AppContext";

const App = () => {
    const { isSeller, isDelivery, isAdmin } = useAppContext();

    return (
        <>
            <Toaster position="top-right" />
            <Routes>
                <Route path="/login" element={<Login />} />
                <Route path="/" element={<AppLayout />}>
                    <Route index element={<Home />} />
                    <Route path="products" element={<Products />} />
                    <Route path="products/:category" element={<Products />} />
                    <Route path="product/:id" element={<ProductPage />} />
                    <Route path="deals" element={<FlashDeals />} />
                    <Route path="search" element={<SearchResults />} />
                    <Route path="orders" element={<MyOrders />} />
                    <Route path="orders/:id" element={<OrderTracking />} />
                    <Route path="checkout" element={<Checkout />} />
                    <Route path="account" element={<AccountSettings />} />
                    <Route path="privacy-policy" element={<PrivacyPolicy />} />
                    <Route
                        path="privacy"
                        element={<Navigate to="/privacy-policy" replace />}
                    />
                    <Route path="terms-of-service" element={<TermsOfService />} />
                    <Route
                        path="terms"
                        element={<Navigate to="/terms-of-service" replace />}
                    />
                    <Route path="contact" element={<ContactUs />} />
                    <Route
                        path="contact-us"
                        element={<Navigate to="/contact" replace />}
                    />
                    <Route
                        path="addresses"
                        element={<Navigate to="/account?section=addresses" replace />}
                    />
                    <Route path="loader" element={<Loading />} />
                </Route>

                {/* Seller pages */}
                <Route path="/seller" element={isSeller ? <SellerLayout /> : <SellerLogin />}>
                    <Route index element={<SellerDashboard />} />
                    <Route path="products" element={<SellerProducts />} />
                    <Route path="products/new" element={<SellerProductForm />} />
                    <Route path="products/:id/edit" element={<SellerProductForm />} />
                    <Route path="orders" element={<SellerOrders />} />
                    <Route path="account" element={<SellerAccountSettings />} />
                </Route>

                {/* Delivery Partner pages */}
                <Route path="/delivery/login" element={<DeliveryLogin />} />
                <Route path="/delivery" element={isDelivery ? <DeliveryLayout /> : <DeliveryLogin />}>
                    <Route index element={<DeliveryDashboard />} />
                    <Route path="account" element={<DeliveryAccountSettings />} />
                </Route>

                {/* Admin pages */}
                <Route path="/admin/login" element={<AdminLogin />} />
                <Route path="/admin" element={isAdmin ? <AdminLayout /> : <AdminLogin />}>
                    <Route index element={<AdminDashboard />} />
                    <Route path="live-map" element={<AdminLiveMap />} />
                    <Route path="orders" element={<AdminOrders />} />
                    <Route path="users" element={<AdminUsers />} />
                    <Route path="sellers" element={<AdminSellers />} />
                    <Route path="delivery-partners" element={<AdminDeliveryPartners />} />
                </Route>
            </Routes>
        </>
    );
};

export default App;
