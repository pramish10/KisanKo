import { createContext, useContext, useState, useMemo, type ReactNode } from "react";
import toast from "react-hot-toast";
import {
    categoriesData,
    dummyAddressData,
    dummyCartData,
    dummyDashboardOrdersData,
    dummyDeliveryPartnerData,
    dummyProducts,
} from "../assets/assets";
import type { Address, CartItem, Category, Order, Product, User } from "../types";

export type AddressInput = Omit<Address, "_id">;

interface AppContextType {
    currency: string;
    user: User | null;
    setUser: React.Dispatch<React.SetStateAction<User | null>>;
    loginUser: (email: string, password: string) => boolean;
    registerUser: (name: string, email: string, phone: string, password: string) => boolean;
    logoutUser: () => void;
    products: Product[];
    categories: Category[];
    cart: CartItem[];
    cartOpen: boolean;
    setCartOpen: React.Dispatch<React.SetStateAction<boolean>>;
    addToCart: (product: Product, quantity?: number) => void;
    updateCartQuantity: (productId: string, quantity: number) => void;
    removeFromCart: (productId: string) => void;
    clearCart: () => void;
    cartCount: number;
    cartSubtotal: number;
    deliveryFee: number;
    tax: number;
    cartTotal: number;
    orders: Order[];
    placeOrder: (address: Address, paymentMethod: "cash" | "online") => Order;
    addresses: Address[];
    addAddress: (input: AddressInput) => Address;
    updateAddress: (id: string, input: AddressInput) => void;
    deleteAddress: (id: string) => void;
    setDefaultAddress: (id: string) => void;
    searchQuery: string;
    setSearchQuery: React.Dispatch<React.SetStateAction<string>>;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

const DEFAULT_DEMO_USER: User = {
    _id: "69bb6caf448f2d818db59122",
    name: "Pramish",
    email: "user@kisanko.com",
    phone: "+977 980-0000000",
    avatar: "",
    addresses: dummyAddressData,
    isAdmin: false,
    createdAt: "2026-03-19T13:38:00.872Z",
    updatedAt: "2026-04-06T08:47:28.984Z",
};

const INITIAL_ORDERS: Order[] = dummyDashboardOrdersData.map((order) => ({
    ...order,
    deliveryPartner: order.deliveryPartner
        ? {
              ...order.deliveryPartner,
              avatar: "",
              vehicleType: "bike" as const,
              isActive: true,
              createdAt: order.createdAt,
          }
        : null,
}));

export const AppProvider = ({ children }: { children: ReactNode }) => {
    const currency = "NPR ";
    const [user, setUser] = useState<User | null>(DEFAULT_DEMO_USER);
    const [products] = useState<Product[]>(dummyProducts);
    const [categories] = useState<Category[]>(categoriesData);
    const [cart, setCart] = useState<CartItem[]>(dummyCartData);
    const [cartOpen, setCartOpen] = useState(false);
    const [orders, setOrders] = useState<Order[]>(INITIAL_ORDERS);
    const [addresses, setAddresses] = useState<Address[]>(dummyAddressData);
    const [searchQuery, setSearchQuery] = useState("");

    const loginUser = (email: string, _password: string) => {
        const displayName = email.split("@")[0] || "Customer";
        setUser({
            ...DEFAULT_DEMO_USER,
            name: displayName.charAt(0).toUpperCase() + displayName.slice(1),
            email,
        });
        toast.success("Welcome back!");
        return true;
    };

    const registerUser = (name: string, email: string, phone: string, _password: string) => {
        setUser({
            ...DEFAULT_DEMO_USER,
            name,
            email,
            phone,
        });
        toast.success("Account created successfully!");
        return true;
    };

    const logoutUser = () => {
        setUser(null);
        toast.success("Signed out successfully");
    };

    const addToCart = (product: Product, quantity = 1) => {
        setCart((prev) => {
            const existing = prev.find((item) => item.product._id === product._id);
            if (existing) {
                return prev.map((item) =>
                    item.product._id === product._id
                        ? { ...item, quantity: Math.min(product.stock, item.quantity + quantity) }
                        : item
                );
            }
            return [...prev, { product, quantity: Math.min(product.stock, quantity) }];
        });
        toast.success(`${product.name} added to cart`);
    };

    const updateCartQuantity = (productId: string, quantity: number) => {
        if (quantity <= 0) {
            setCart((prev) => prev.filter((item) => item.product._id !== productId));
            return;
        }
        setCart((prev) =>
            prev.map((item) =>
                item.product._id === productId
                    ? { ...item, quantity: Math.min(item.product.stock, quantity) }
                    : item
            )
        );
    };

    const removeFromCart = (productId: string) => {
        setCart((prev) => prev.filter((item) => item.product._id !== productId));
        toast.success("Item removed from cart");
    };

    const clearCart = () => {
        setCart([]);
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

    const addAddress = (input: AddressInput): Address => {
        const newAddress: Address = {
            ...input,
            _id: `addr_${Date.now().toString(16)}`,
            isDefault: addresses.length === 0 ? true : input.isDefault,
        };
        setAddresses((prev) => {
            const updated = newAddress.isDefault
                ? prev.map((a) => ({ ...a, isDefault: false }))
                : prev;
            return [newAddress, ...updated];
        });
        toast.success("Address saved successfully");
        return newAddress;
    };

    const updateAddress = (id: string, input: AddressInput) => {
        setAddresses((prev) =>
            prev.map((addr) => {
                if (addr._id === id) {
                    return { ...addr, ...input };
                }
                return input.isDefault ? { ...addr, isDefault: false } : addr;
            })
        );
        toast.success("Address updated");
    };

    const deleteAddress = (id: string) => {
        setAddresses((prev) => {
            const remaining = prev.filter((a) => a._id !== id);
            if (remaining.length > 0 && !remaining.some((a) => a.isDefault)) {
                remaining[0] = { ...remaining[0], isDefault: true };
            }
            return remaining;
        });
        toast.success("Address removed");
    };

    const setDefaultAddress = (id: string) => {
        setAddresses((prev) =>
            prev.map((addr) => ({
                ...addr,
                isDefault: addr._id === id,
            }))
        );
        toast.success("Default delivery address updated");
    };

    const placeOrder = (address: Address, paymentMethod: "cash" | "online"): Order => {
        const now = new Date().toISOString();
        const otp = String(Math.floor(100000 + Math.random() * 900000));
        const assignedPartner = dummyDeliveryPartnerData[0];

        const newOrder: Order = {
            _id: `69d${Date.now().toString(16).slice(-13)}`,
            user: user
                ? { _id: user._id, name: user.name, email: user.email, phone: user.phone }
                : DEFAULT_DEMO_USER._id,
            items: cart.map(({ product, quantity }) => ({
                product: product._id,
                name: product.name,
                image: product.image,
                price: product.price,
                quantity,
                unit: product.unit,
            })),
            shippingAddress: {
                label: address.label,
                address: address.address,
                city: address.city,
                state: address.state,
                zip: address.zip,
                lat: address.lat,
                lng: address.lng,
            },
            paymentMethod,
            subtotal: cartSubtotal,
            deliveryFee,
            tax,
            total: cartTotal,
            status: "Placed",
            statusHistory: [
                {
                    status: "Placed",
                    timestamp: now,
                    note: "Order placed successfully",
                },
            ],
            deliveryPartner: assignedPartner
                ? {
                      _id: assignedPartner._id,
                      name: assignedPartner.name,
                      email: assignedPartner.email,
                      phone: assignedPartner.phone,
                      avatar: assignedPartner.avatar,
                      vehicleType: "bike",
                      isActive: assignedPartner.isActive,
                      createdAt: assignedPartner.createdAt,
                  }
                : null,
            deliveryOtp: otp,
            isPaid: paymentMethod === "online",
            createdAt: now,
        };

        setOrders((prev) => [newOrder, ...prev]);
        setCart([]);
        toast.success("Order placed successfully!");
        return newOrder;
    };

    const value: AppContextType = {
        currency,
        user,
        setUser,
        loginUser,
        registerUser,
        logoutUser,
        products,
        categories,
        cart,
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
        placeOrder,
        addresses,
        addAddress,
        updateAddress,
        deleteAddress,
        setDefaultAddress,
        searchQuery,
        setSearchQuery,
    };

    return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
};

export const useAppContext = () => {
    const context = useContext(AppContext);
    if (!context) {
        throw new Error("useAppContext must be used within an AppProvider");
    }
    return context;
};
