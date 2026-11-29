import { createContext, useContext } from "react";
import type { Address, CartItem, Category, Order, Product, User } from "../types";

export type AddressInput = Omit<Address, "_id">;

export interface AppContextType {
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

export const AppContext = createContext<AppContextType | undefined>(undefined);

export const useAppContext = () => {
    const context = useContext(AppContext);
    if (!context) {
        throw new Error("useAppContext must be used within an AppProvider");
    }
    return context;
};
