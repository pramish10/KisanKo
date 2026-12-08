import { useState, useMemo, useEffect, useCallback, useRef, type ReactNode } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import toast from "react-hot-toast";
import { categoriesData } from "../assets/assets";
import type {
    Address,
    CartItem,
    Category,
    DeliveryPartner,
    Order,
    Product,
    Seller,
    User,
} from "../types";
import { triggerNotificationsRefresh } from "../utils/notifications";
import {
    AppContext,
    normalizeBackendOrder,
    type AddressInput,
    type AppContextType,
    type AuthRole,
} from "./AppContext";

const configuredBackendUrl = (import.meta.env.VITE_BACKEND_URL || "")
    .trim()
    .replace(/^["']|["']$/g, "")
    .replace(/\/+$/, "");

axios.defaults.withCredentials = true;
// In production on Vercel, call same-origin /api/* (proxied via client/vercel.json)
// so auth cookies are first-party and not blocked in Edge InPrivate / Safari / Incognito.
axios.defaults.baseURL = import.meta.env.DEV ? configuredBackendUrl : "";

export const AppProvider = ({ children }: { children: ReactNode }) => {
    const currency = "NPR ";
    const navigate = useNavigate();
    const [isSeller, setIsSeller] = useState<boolean>(false);
    const [seller, setSeller] = useState<Seller | null>(null);
    const [isDelivery, setIsDelivery] = useState<boolean>(false);
    const [deliveryPartner, setDeliveryPartner] = useState<DeliveryPartner | null>(null);
    const [isAdmin, setIsAdmin] = useState<boolean>(false);
    const [user, setUser] = useState<User | null>(null);
    const [authLoading, setAuthLoading] = useState<boolean>(true);
    const [products, setProducts] = useState<Product[]>([]);
    const [categories] = useState<Category[]>(categoriesData);
    const [cartItems, setCartItems] = useState<Record<string, number>>({});
    const [cartOpen, setCartOpen] = useState(false);
    const [orders, setOrders] = useState<Order[]>([]);
    const [addresses, setAddresses] = useState<Address[]>([]);
    const [searchQuery, setSearchQuery] = useState("");
    const skipCartSyncRef = useRef(true);

    // Fetch All Products
    const fetchProducts = useCallback(async () => {
        try {
            const { data } = await axios.get("/api/product/list");
            if (data.success) {
                setProducts(data.products);
            } else {
                toast.error(data.message);
            }
        } catch (error) {
            const message = error instanceof Error ? error.message : "Something went wrong";
            toast.error(message);
        }
    }, []);

    // Fetch Seller Auth Status and Profile
    const fetchSeller = useCallback(async () => {
        try {
            const { data } = await axios.get("/api/seller/is-auth");
            if (data.success) {
                setIsSeller(true);
                setSeller(data.seller || null);
            } else {
                setIsSeller(false);
                setSeller(null);
            }
        } catch {
            setIsSeller(false);
            setSeller(null);
        }
    }, []);

    // Fetch Delivery Partner Auth Status and Profile
    const fetchDeliveryPartner = useCallback(async () => {
        try {
            const { data } = await axios.get("/api/delivery/is-auth");
            if (data.success) {
                setIsDelivery(true);
                setDeliveryPartner(data.partner || null);
            } else {
                setIsDelivery(false);
                setDeliveryPartner(null);
            }
        } catch {
            setIsDelivery(false);
            setDeliveryPartner(null);
        }
    }, []);

    // Fetch User Auth Status, User Data and Cart Items
    const fetchUser = useCallback(async () => {
        try {
            const { data } = await axios.get("/api/user/is-auth");
            if (data.success) {
                setUser(data.user);
                skipCartSyncRef.current = true;
                setCartItems(data.user.cartItems || {});
            } else {
                setUser(null);
            }
        } catch {
            setUser(null);
        }
    }, []);

    // Fetch User Addresses
    const fetchAddresses = useCallback(async () => {
        try {
            const { data } = await axios.get("/api/address/get");
            if (data.success) {
                setAddresses(data.addresses || []);
            } else {
                toast.error(data.message);
            }
        } catch (error) {
            const message = error instanceof Error ? error.message : "Something went wrong";
            toast.error(message);
        }
    }, []);

    // Fetch User Orders
    const fetchUserOrders = useCallback(async () => {
        try {
            const { data } = await axios.get("/api/order/user");
            if (data.success) {
                setOrders((data.orders || []).map(normalizeBackendOrder));
            }
        } catch (error) {
            console.error(error);
        }
    }, []);

    const clearOtherRoleSessions = useCallback((activeRole: AuthRole) => {
        if (activeRole !== "user") {
            skipCartSyncRef.current = true;
            setUser(null);
            setCartItems({});
            setCartOpen(false);
            setAddresses([]);
            setOrders([]);
        }
        if (activeRole !== "seller") {
            setIsSeller(false);
            setSeller(null);
        }
        if (activeRole !== "delivery") {
            setIsDelivery(false);
            setDeliveryPartner(null);
        }
        if (activeRole !== "admin") {
            setIsAdmin(false);
        }
    }, []);

    // Initial load: seller auth, delivery auth, admin auth, user auth, products
    useEffect(() => {
        const init = async () => {
            let sellerAuth = false;
            let sellerData: Seller | null = null;
            let deliveryAuth = false;
            let deliveryData: DeliveryPartner | null = null;
            let adminAuth = false;
            let userData: User | null = null;

            try {
                const { data } = await axios.get("/api/seller/is-auth");
                if (data.success) {
                    sellerAuth = true;
                    sellerData = data.seller || null;
                }
            } catch {
                // not authenticated as seller
            }

            try {
                const { data } = await axios.get("/api/delivery/is-auth");
                if (data.success) {
                    deliveryAuth = true;
                    deliveryData = data.partner || null;
                }
            } catch {
                // not authenticated as delivery partner
            }

            try {
                const { data } = await axios.get("/api/admin/is-auth");
                if (data.success) {
                    adminAuth = true;
                }
            } catch {
                // not authenticated as admin
            }

            try {
                const { data } = await axios.get("/api/user/is-auth");
                if (data.success && data.user) {
                    userData = data.user;
                }
            } catch {
                // not authenticated as customer
            }

            // If multiple legacy cookies coexist from before single-role isolation,
            // keep only the role matching the current portal and clear the rest.
            const pathname = window.location.pathname;
            let activeRole: AuthRole | null = null;
            if (pathname.startsWith("/seller") && sellerAuth) {
                activeRole = "seller";
            } else if (pathname.startsWith("/delivery") && deliveryAuth) {
                activeRole = "delivery";
            } else if (pathname.startsWith("/admin") && adminAuth) {
                activeRole = "admin";
            } else if (userData) {
                activeRole = "user";
            } else if (sellerAuth) {
                activeRole = "seller";
            } else if (deliveryAuth) {
                activeRole = "delivery";
            } else if (adminAuth) {
                activeRole = "admin";
            }

            const cleanupCalls: Promise<unknown>[] = [];
            if (activeRole && activeRole !== "user" && userData) {
                userData = null;
                cleanupCalls.push(axios.get("/api/user/logout").catch(() => {}));
            }
            if (activeRole && activeRole !== "seller" && sellerAuth) {
                sellerAuth = false;
                sellerData = null;
                cleanupCalls.push(axios.get("/api/seller/logout").catch(() => {}));
            }
            if (activeRole && activeRole !== "delivery" && deliveryAuth) {
                deliveryAuth = false;
                deliveryData = null;
                cleanupCalls.push(axios.get("/api/delivery/logout").catch(() => {}));
            }
            if (activeRole && activeRole !== "admin" && adminAuth) {
                adminAuth = false;
                cleanupCalls.push(axios.get("/api/admin/logout").catch(() => {}));
            }
            if (cleanupCalls.length > 0) {
                await Promise.all(cleanupCalls);
            }

            setIsSeller(sellerAuth);
            setSeller(sellerData);
            setIsDelivery(deliveryAuth);
            setDeliveryPartner(deliveryData);
            setIsAdmin(adminAuth);
            if (userData) {
                setUser(userData);
                skipCartSyncRef.current = true;
                setCartItems(userData.cartItems || {});
            } else {
                setUser(null);
            }
            setAuthLoading(false);

            try {
                const { data } = await axios.get("/api/product/list");
                if (data.success) {
                    setProducts(data.products);
                } else {
                    toast.error(data.message);
                }
            } catch (error) {
                const message = error instanceof Error ? error.message : "Something went wrong";
                toast.error(message);
            }
        };

        init();
    }, []);

    // Load user addresses & orders whenever user logs in
    useEffect(() => {
        if (!user) return;
        const loadUserData = async () => {
            try {
                const { data } = await axios.get("/api/address/get");
                if (data.success) {
                    setAddresses(data.addresses || []);
                }
            } catch (error) {
                console.error(error);
            }
            try {
                const { data } = await axios.get("/api/order/user");
                if (data.success) {
                    setOrders((data.orders || []).map(normalizeBackendOrder));
                }
            } catch (error) {
                console.error(error);
            }
        };
        loadUserData();
    }, [user]);

    // Update Database Cart Items
    useEffect(() => {
        if (!user) return;
        if (skipCartSyncRef.current) {
            skipCartSyncRef.current = false;
            return;
        }

        const updateCart = async () => {
            try {
                const { data } = await axios.post("/api/cart/update", { cartItems });
                if (!data.success) {
                    toast.error(data.message);
                }
            } catch (error) {
                const message = error instanceof Error ? error.message : "Something went wrong";
                toast.error(message);
            }
        };

        updateCart();
    }, [cartItems, user]);

    const loginUser = async (email: string, password: string): Promise<boolean> => {
        try {
            const { data } = await axios.post("/api/user/login", { email, password });
            if (data.success) {
                clearOtherRoleSessions("user");
                await fetchUser();
                toast.success("Welcome back!");
                navigate("/");
                return true;
            }
            toast.error(data.message);
            return false;
        } catch (error) {
            const message = error instanceof Error ? error.message : "Something went wrong";
            toast.error(message);
            return false;
        }
    };

    const registerUser = async (
        name: string,
        email: string,
        phone: string,
        password: string
    ): Promise<boolean> => {
        try {
            const { data } = await axios.post("/api/user/register", { name, email, phone, password });
            if (data.success) {
                toast.success(data.message || "Account created successfully! Please sign in.");
                return true;
            }
            toast.error(data.message);
            return false;
        } catch (error) {
            const message = error instanceof Error ? error.message : "Something went wrong";
            toast.error(message);
            return false;
        }
    };

    const updateUserProfile = async (input: {
        name: string;
        email: string;
        phone: string;
    }): Promise<boolean> => {
        try {
            const { data } = await axios.put("/api/user/profile", input);
            if (data.success && data.user) {
                setUser(data.user);
                triggerNotificationsRefresh();
                toast.success(data.message || "Account information updated");
                return true;
            }
            toast.error(data.message || "Failed to update account information");
            return false;
        } catch (error) {
            const message = error instanceof Error ? error.message : "Something went wrong";
            toast.error(message);
            return false;
        }
    };

    const changeUserPassword = async (
        currentPassword: string,
        newPassword: string
    ): Promise<boolean> => {
        try {
            const { data } = await axios.put("/api/user/password", {
                currentPassword,
                newPassword,
            });
            if (data.success) {
                triggerNotificationsRefresh();
                toast.success(data.message || "Password updated successfully");
                return true;
            }
            toast.error(data.message || "Failed to update password");
            return false;
        } catch (error) {
            const message = error instanceof Error ? error.message : "Something went wrong";
            toast.error(message);
            return false;
        }
    };

    const logoutUser = async (): Promise<void> => {
        try {
            const { data } = await axios.get("/api/user/logout");
            if (data.success) {
                toast.success(data.message);
                skipCartSyncRef.current = true;
                setUser(null);
                setCartItems({});
                setCartOpen(false);
                setAddresses([]);
                setOrders([]);
                navigate("/");
            } else {
                toast.error(data.message);
            }
        } catch (error) {
            const message = error instanceof Error ? error.message : "Something went wrong";
            toast.error(message);
        }
    };

    const updateSellerProfile = async (input: {
        name: string;
        shopName: string;
        email: string;
        phone: string;
        location?: { address: string; lat: number; lng: number };
    }): Promise<boolean> => {
        try {
            const { data } = await axios.put("/api/seller/profile", input);
            if (data.success && data.seller) {
                setSeller(data.seller);
                triggerNotificationsRefresh();
                toast.success(data.message || "Seller account information updated");
                return true;
            }
            toast.error(data.message || "Failed to update seller account");
            return false;
        } catch (error) {
            const message = error instanceof Error ? error.message : "Something went wrong";
            toast.error(message);
            return false;
        }
    };

    const changeSellerPassword = async (
        currentPassword: string,
        newPassword: string
    ): Promise<boolean> => {
        try {
            const { data } = await axios.put("/api/seller/password", {
                currentPassword,
                newPassword,
            });
            if (data.success) {
                triggerNotificationsRefresh();
                toast.success(data.message || "Password updated successfully");
                return true;
            }
            toast.error(data.message || "Failed to update password");
            return false;
        } catch (error) {
            const message = error instanceof Error ? error.message : "Something went wrong";
            toast.error(message);
            return false;
        }
    };

    const logoutSeller = async (): Promise<void> => {
        try {
            const { data } = await axios.get("/api/seller/logout");
            if (data.success) {
                toast.success(data.message);
                setIsSeller(false);
                setSeller(null);
                navigate("/");
            } else {
                toast.error(data.message);
            }
        } catch (error) {
            const message = error instanceof Error ? error.message : "Something went wrong";
            toast.error(message);
        }
    };

    const updateDeliveryProfile = async (input: {
        name: string;
        email: string;
        phone: string;
        vehicleType: "bike" | "scooter" | "car";
    }): Promise<boolean> => {
        try {
            const { data } = await axios.put("/api/delivery/profile", input);
            if (data.success && data.partner) {
                setDeliveryPartner(data.partner);
                triggerNotificationsRefresh();
                toast.success(data.message || "Account information updated");
                return true;
            }
            toast.error(data.message || "Failed to update delivery partner account");
            return false;
        } catch (error) {
            const message = error instanceof Error ? error.message : "Something went wrong";
            toast.error(message);
            return false;
        }
    };

    const changeDeliveryPassword = async (
        currentPassword: string,
        newPassword: string
    ): Promise<boolean> => {
        try {
            const { data } = await axios.put("/api/delivery/password", {
                currentPassword,
                newPassword,
            });
            if (data.success) {
                triggerNotificationsRefresh();
                toast.success(data.message || "Password updated successfully");
                return true;
            }
            toast.error(data.message || "Failed to update password");
            return false;
        } catch (error) {
            const message = error instanceof Error ? error.message : "Something went wrong";
            toast.error(message);
            return false;
        }
    };

    const logoutDelivery = async (): Promise<void> => {
        try {
            const { data } = await axios.get("/api/delivery/logout");
            if (data.success) {
                toast.success(data.message);
                setIsDelivery(false);
                setDeliveryPartner(null);
                navigate("/delivery/login");
            } else {
                toast.error(data.message);
            }
        } catch (error) {
            const message = error instanceof Error ? error.message : "Something went wrong";
            toast.error(message);
        }
    };

    const logoutAdmin = async (): Promise<void> => {
        try {
            const { data } = await axios.get("/api/admin/logout");
            if (data.success) {
                toast.success(data.message);
                setIsAdmin(false);
                navigate("/");
            } else {
                toast.error(data.message);
            }
        } catch (error) {
            const message = error instanceof Error ? error.message : "Something went wrong";
            toast.error(message);
        }
    };

    const cart = useMemo<CartItem[]>(() => {
        const items: CartItem[] = [];
        for (const [productId, quantity] of Object.entries(cartItems)) {
            if (quantity > 0) {
                const product = products.find((p) => p._id === productId);
                if (product) {
                    items.push({ product, quantity });
                }
            }
        }
        return items;
    }, [cartItems, products]);

    const addToCart = (product: Product, quantity = 1) => {
        if (!user) return;
        const maxStock = product.stock > 0 ? product.stock : 99;
        setCartItems((prev) => {
            const current = prev[product._id] || 0;
            return {
                ...prev,
                [product._id]: Math.min(maxStock, current + quantity),
            };
        });
        toast.success(`${product.name} added to cart`);
    };

    const updateCartQuantity = (productId: string, quantity: number) => {
        setCartItems((prev) => {
            const next = { ...prev };
            if (quantity <= 0) {
                delete next[productId];
                return next;
            }
            const product = products.find((p) => p._id === productId);
            const maxStock = product && product.stock > 0 ? product.stock : quantity;
            next[productId] = Math.min(maxStock, quantity);
            return next;
        });
    };

    const removeFromCart = (productId: string) => {
        setCartItems((prev) => {
            const next = { ...prev };
            delete next[productId];
            return next;
        });
        toast.success("Item removed from cart");
    };

    const clearCart = () => {
        setCartItems({});
    };

    const cartCount = useMemo(
        () => cart.reduce((sum, item) => sum + item.quantity, 0),
        [cart]
    );

    const cartSubtotal = useMemo(
        () => cart.reduce((sum, item) => sum + item.product.price * item.quantity, 0),
        [cart]
    );

    const deliveryFee = useMemo(() => {
        if (cartSubtotal === 0 || cartSubtotal >= 500) return 0;
        return 50;
    }, [cartSubtotal]);

    const tax = useMemo(() => Number((cartSubtotal * 0.08).toFixed(2)), [cartSubtotal]);

    const cartTotal = useMemo(
        () => Number((cartSubtotal + deliveryFee + tax).toFixed(2)),
        [cartSubtotal, deliveryFee, tax]
    );

    const addAddress = async (input: AddressInput): Promise<boolean> => {
        try {
            const { data } = await axios.post("/api/address/add", { address: input });
            if (data.success) {
                toast.success(data.message);
                await fetchAddresses();
                return true;
            }
            toast.error(data.message);
            return false;
        } catch (error) {
            const message = error instanceof Error ? error.message : "Something went wrong";
            toast.error(message);
            return false;
        }
    };

    const updateAddress = async (id: string, input: AddressInput): Promise<boolean> => {
        try {
            const { data } = await axios.put(`/api/address/update/${id}`, { address: input });
            if (data.success) {
                toast.success(data.message || "Address updated");
                await fetchAddresses();
                return true;
            }
            toast.error(data.message || "Failed to update address");
            return false;
        } catch (error) {
            const message = error instanceof Error ? error.message : "Something went wrong";
            toast.error(message);
            return false;
        }
    };

    const deleteAddress = async (id: string): Promise<boolean> => {
        try {
            const { data } = await axios.delete(`/api/address/delete/${id}`);
            if (data.success) {
                toast.success(data.message || "Address removed");
                await fetchAddresses();
                return true;
            }
            toast.error(data.message || "Failed to remove address");
            return false;
        } catch (error) {
            const message = error instanceof Error ? error.message : "Something went wrong";
            toast.error(message);
            return false;
        }
    };

    const setDefaultAddress = async (id: string): Promise<boolean> => {
        try {
            const { data } = await axios.put(`/api/address/default/${id}`);
            if (data.success) {
                toast.success(data.message || "Default delivery address updated");
                await fetchAddresses();
                return true;
            }
            toast.error(data.message || "Failed to update default address");
            return false;
        } catch (error) {
            const message = error instanceof Error ? error.message : "Something went wrong";
            toast.error(message);
            return false;
        }
    };

    const value: AppContextType = {
        currency,
        navigate,
        axios,
        authLoading,
        clearOtherRoleSessions,
        isSeller,
        setIsSeller,
        seller,
        setSeller,
        fetchSeller,
        logoutSeller,
        updateSellerProfile,
        changeSellerPassword,
        isDelivery,
        setIsDelivery,
        deliveryPartner,
        setDeliveryPartner,
        fetchDeliveryPartner,
        logoutDelivery,
        updateDeliveryProfile,
        changeDeliveryPassword,
        isAdmin,
        setIsAdmin,
        logoutAdmin,
        user,
        setUser,
        fetchUser,
        loginUser,
        registerUser,
        logoutUser,
        updateUserProfile,
        changeUserPassword,
        products,
        fetchProducts,
        categories,
        cart,
        cartItems,
        setCartItems,
        cartOpen,
        setCartOpen,
        addToCart,
        updateCartQuantity,
        removeFromCart,
        clearCart,
        cartCount,
        cartSubtotal,
        deliveryFee,
        tax,
        cartTotal,
        orders,
        fetchUserOrders,
        addresses,
        fetchAddresses,
        addAddress,
        updateAddress,
        deleteAddress,
        setDefaultAddress,
        searchQuery,
        setSearchQuery,
    };

    return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
};
