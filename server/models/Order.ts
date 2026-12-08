import mongoose, { Document, Model, Schema, Types } from "mongoose";

export interface IOrderItem {
    product: string;
    quantity: number;
}

export interface IOrderStatusHistory {
    status: string;
    timestamp: string;
    note: string;
}

export interface IPickupLocation {
    sellerName: string;
    shopName: string;
    address: string;
    phone: string;
    lat: number;
    lng: number;
}

export interface ILiveLocation {
    lat: number;
    lng: number;
    updatedAt?: string;
}

export type DeliveryDispatchMode = "" | "manual" | "auto";
export type DeliveryAssignmentStatus = "" | "pending" | "accepted" | "rejected";

export interface IOrder extends Document {
    userId: string;
    sellerId?: string;
    items: IOrderItem[];
    subtotal: number;
    deliveryFee: number;
    tax: number;
    amount: number;
    total: number;
    address: string;
    pickupLocation?: IPickupLocation;
    deliveryPartner?: Types.ObjectId | null;
    deliveryMode: DeliveryDispatchMode;
    assignmentStatus: DeliveryAssignmentStatus;
    nearbyRadiusKm: number;
    acceptedAt?: Date | null;
    liveLocation?: ILiveLocation;
    status: string;
    statusHistory: IOrderStatusHistory[];
    deliveryOtp: string;
    paymentType: string;
    isPaid: boolean;
}

const orderSchema = new Schema<IOrder>({
    userId: { type: String, required: true, ref: 'user' },
    sellerId: { type: String, default: '' },
    items: [
        {
            product: { type: String, required: true, ref: 'product' },
            quantity: { type: Number, required: true },
        },
    ],
    subtotal: { type: Number, default: 0 },
    deliveryFee: { type: Number, default: 0 },
    tax: { type: Number, default: 0 },
    amount: { type: Number, required: true },
    total: { type: Number, required: true },
    address: { type: String, required: true, ref: 'address' },
    pickupLocation: {
        sellerName: { type: String, default: 'Primary Seller' },
        shopName: { type: String, default: 'KisanKo Store' },
        address: { type: String, default: 'Lazimpat Road, Kathmandu 44600' },
        phone: { type: String, default: '' },
        lat: { type: Number, default: 27.7215 },
        lng: { type: Number, default: 85.3208 },
    },
    deliveryPartner: {
        type: Schema.Types.ObjectId,
        ref: 'deliveryPartner',
        default: null,
    },
    deliveryMode: {
        type: String,
        enum: ['', 'manual', 'auto'],
        default: '',
    },
    assignmentStatus: {
        type: String,
        enum: ['', 'pending', 'accepted', 'rejected'],
        default: '',
    },
    nearbyRadiusKm: {
        type: Number,
        default: 15,
    },
    acceptedAt: {
        type: Date,
        default: null,
    },
    liveLocation: {
        lat: { type: Number, default: 0 },
        lng: { type: Number, default: 0 },
        updatedAt: { type: String, default: '' },
    },
    status: { type: String, default: 'Placed' },
    statusHistory: [
        {
            status: { type: String, required: true },
            timestamp: { type: String, required: true },
            note: { type: String, default: '' },
        },
    ],
    deliveryOtp: { type: String, default: '' },
    paymentType: { type: String, required: true },
    isPaid: { type: Boolean, required: true, default: false },
}, { timestamps: true });

const Order: Model<IOrder> = mongoose.models.order || mongoose.model<IOrder>('order', orderSchema);

export default Order;
