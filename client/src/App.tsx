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
            </Routes>
        </>
    );
};

export default App;
