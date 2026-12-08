export interface User {
    _id: string;
    name: string;
    email: string;
    phone?: string;
    avatar?: string;
    addresses?: Address[];
    cartItems?: Record<string, number>;
    isAdmin?: boolean;
    isSeller?: boolean;
    createdAt?: string;
    updatedAt?: string;
}

export interface Address {
    _id: string;
    label: string;
    address: string;
    city: string;
    state: string;
    zip: string;
    isDefault: boolean;
    lat: number;
    lng: number;
}

export interface Category {
    slug: string;
    name: string;
    image: string;
}

export interface Product {
    _id: string;
    name: string;
    description: string;
    price: number;
    originalPrice: number;
    image: string;
    category: string;
    unit: string;
    stock: number;
    inStock?: boolean;
    isOrganic: boolean;
    rating: number;
    reviewCount: number;
    discount: number;
    createdAt: string;
}

export interface CartItem {
    product: Product;
    quantity: number;
}

export interface OrderItem {
    product: string;
    name: string;
    image: string;
    price: number;
    quantity: number;
    unit: string;
}

export interface GeoLocation {
    address?: string;
    lat: number;
    lng: number;
    updatedAt?: string | null;
}

export interface PickupLocation {
    sellerName: string;
    shopName: string;
    address: string;
    phone?: string;
    lat: number;
    lng: number;
}

export interface Seller {
    _id: string;
    name: string;
    shopName: string;
    email: string;
    phone: string;
    location?: GeoLocation;
    isActive: boolean;
    createdAt?: string | null;
    updatedAt?: string | null;
}

export interface DeliveryPartner {
    _id: string;
    name: string;
    email: string;
    phone: string;
    avatar?: string;
    vehicleType: "bike" | "scooter" | "car";
    location?: GeoLocation;
    hasLiveLocation?: boolean;
    activeDeliveries?: number;
    distanceKm?: number;
    isActive: boolean;
    isAvailable?: boolean;
    createdAt?: string | null;
    updatedAt?: string | null;
}

export type NotificationRole = "customer" | "seller" | "delivery";

export interface NotificationItem {
    _id: string;
    recipientRole: NotificationRole;
    title: string;
    message: string;
    type: "order" | "delivery" | "account" | "product" | "system";
    link: string;
    isRead: boolean;
    createdAt: string;
}

export interface Order {
    _id: string;
    user: string | { _id: string; name: string; email: string; phone?: string };
    sellerId?: string;
    items: OrderItem[];
    shippingAddress: Omit<Address, "_id" | "isDefault">;
    pickupLocation?: PickupLocation;
    liveLocation?: { lat: number; lng: number; updatedAt?: string };
    paymentMethod: string;
    paymentType?: string;
    subtotal: number;
    deliveryFee: number;
    tax: number;
    amount?: number;
    total: number;
    status: string;
    deliveryMode?: "" | "manual" | "auto";
    assignmentStatus?: "" | "pending" | "accepted" | "rejected";
    nearbyRadiusKm?: number;
    acceptedAt?: string | null;
    distanceToPickupKm?: number;
    pickupToCustomerKm?: number;
    statusHistory: { status: string; timestamp: string; note: string }[];
    deliveryPartner: DeliveryPartner | null;
    deliveryOtp: string;
    isPaid: boolean;
    createdAt: string;
}
