import mongoose, { Document, Model, Schema } from "mongoose";

export interface IOrderItem {
    product: string;
    quantity: number;
}

export interface IOrderStatusHistory {
    status: string;
    timestamp: string;
    note: string;
}

export interface IOrder extends Document {
    userId: string;
    items: IOrderItem[];
    subtotal: number;
    deliveryFee: number;
    tax: number;
    amount: number;
    total: number;
    address: string;
    status: string;
    statusHistory: IOrderStatusHistory[];
    deliveryOtp: string;
    paymentType: string;
    isPaid: boolean;
}

const orderSchema = new Schema<IOrder>({
    userId: { type: String, required: true, ref: 'user' },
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
