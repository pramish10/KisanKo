import { Toaster } from "react-hot-toast";
import { Route, Routes } from "react-router-dom";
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
import Addresses from "./pages/Addresses";
import SellerLayout from "./pages/seller/SellerLayout";
import SellerDashboard from "./pages/seller/SellerDashboard";
import SellerProducts from "./pages/seller/SellerProducts";
import SellerProductForm from "./pages/seller/SellerProductForm";
import SellerOrders from "./pages/seller/SellerOrders";
import SellerDeliveryPartners from "./pages/seller/SellerDeliveryPartners";
import DeliveryLogin from "./pages/delivery/DeliveryLogin";
import DeliveryLayout from "./pages/delivery/DeliveryLayout";
import DeliveryDashboard from "./pages/delivery/DeliveryDashboard";

const App = () => {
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
                    <Route path="addresses" element={<Addresses />} />
                </Route>

                {/* Seller pages */}
                <Route path="/seller" element={<SellerLayout />}>
                    <Route index element={<SellerDashboard />} />
                    <Route path="products" element={<SellerProducts />} />
                    <Route path="products/new" element={<SellerProductForm />} />
                    <Route path="products/:id/edit" element={<SellerProductForm />} />
                    <Route path="orders" element={<SellerOrders />} />
                    <Route path="delivery-partners" element={<SellerDeliveryPartners />} />
                </Route>

                {/* Delivery Partner pages */}
                <Route path="/delivery/login" element={<DeliveryLogin />} />
                <Route path="/delivery" element={<DeliveryLayout />}>
                    <Route index element={<DeliveryDashboard />} />
                </Route>
            </Routes>
        </>
    );
};

export default App;
