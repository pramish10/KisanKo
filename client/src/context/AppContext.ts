import { createContext, useContext } from "react";
import type { NavigateFunction } from "react-router-dom";
import type { AxiosStatic } from "axios";
import type { Address, CartItem, Category, Order, Product, User } from "../types";

export type AddressInput = Omit<Address, "_id">;

export interface RawPopulatedOrderItem {
    product: Product | string;
    quantity: number;
}

export interface RawBackendOrder {
    _id: string;
    userId: string | { _id: string; name: string; email: string; phone?: string };
    items: RawPopulatedOrderItem[];
    address?: Partial<Address> | string;
    paymentType?: string;
    subtotal?: number;
    deliveryFee?: number;
    tax?: number;
    amount?: number;
    total?: number;
    status?: string;
    statusHistory?: { status: string; timestamp: string; note: string }[];
    deliveryOtp?: string;
    isPaid?: boolean;
    createdAt: string;
}

export const normalizeBackendOrder = (raw: RawBackendOrder): Order => {
    const addr = typeof raw.address === "object" && raw.address !== null ? raw.address : undefined;
    const total = Number(raw.total ?? raw.amount ?? 0);
    const subtotal = Number(raw.subtotal ?? total);
    const deliveryFee = Number(raw.deliveryFee ?? 0);
    const tax = Number(raw.tax ?? 0);

    return {
        _id: raw._id,
        user: raw.userId,
        items: (raw.items || []).map((entry) => {
            const prod =
                typeof entry.product === "object" && entry.product !== null ? entry.product : null;
            return {
                product: prod ? prod._id : String(entry.product),
                name: prod?.name || "Product",
                image: prod?.image || "",
                price: Number(prod?.price ?? 0),
                quantity: entry.quantity,
                unit: prod?.unit || "",
            };
        }),
        shippingAddress: {
            label: addr?.label || "Home",
            address: addr?.address || "",
            city: addr?.city || "",
            state: addr?.state || "",
            zip: addr?.zip || "",
            lat: Number(addr?.lat ?? 27.7172),
            lng: Number(addr?.lng ?? 85.324),
        },
        paymentMethod: raw.paymentType === "Online" ? "online" : "cash",
        paymentType: raw.paymentType || "COD",
        subtotal,
        deliveryFee,
        tax,
        amount: Number(raw.amount ?? total),
        total,
        status: raw.status || "Placed",
        statusHistory: raw.statusHistory?.length
            ? raw.statusHistory
            : [{ status: raw.status || "Placed", timestamp: raw.createdAt, note: "Order placed" }],
        deliveryPartner: null,
        deliveryOtp: raw.deliveryOtp || "",
        isPaid: Boolean(raw.isPaid),
        createdAt: raw.createdAt,
    };
};

export interface AppContextType {
    currency: string;
    navigate: NavigateFunction;
    axios: AxiosStatic;
    isSeller: boolean;
    setIsSeller: React.Dispatch<React.SetStateAction<boolean>>;
    isDelivery: boolean;
    setIsDelivery: React.Dispatch<React.SetStateAction<boolean>>;
    isAdmin: boolean;
    setIsAdmin: React.Dispatch<React.SetStateAction<boolean>>;
    user: User | null;
    setUser: React.Dispatch<React.SetStateAction<User | null>>;
    fetchUser: () => Promise<void>;
    loginUser: (email: string, password: string) => Promise<boolean>;
    registerUser: (name: string, email: string, phone: string, password: string) => Promise<boolean>;
    logoutUser: () => Promise<void>;
    updateUserProfile: (input: { name: string; email: string; phone: string }) => Promise<boolean>;
    changeUserPassword: (currentPassword: string, newPassword: string) => Promise<boolean>;
    products: Product[];
    fetchProducts: () => Promise<void>;
    categories: Category[];
    cart: CartItem[];
    cartItems: Record<string, number>;
    setCartItems: React.Dispatch<React.SetStateAction<Record<string, number>>>;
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
    fetchUserOrders: () => Promise<void>;
    addresses: Address[];
    fetchAddresses: () => Promise<void>;
    addAddress: (input: AddressInput) => Promise<boolean>;
    updateAddress: (id: string, input: AddressInput) => Promise<boolean>;
    deleteAddress: (id: string) => Promise<boolean>;
    setDefaultAddress: (id: string) => Promise<boolean>;
    searchQuery: string;
    setSearchQuery: React.Dispatch<React.SetStateAction<string>>;
}

export const AppContext = createContext<AppContextType | undefined>(undefined);

export const useAppContext = () => {
    const context = useContext(AppContext);
    if (!context) {
        throw new Error("useAppContext must be used within an AppProvider");
    }
    return context;
};
