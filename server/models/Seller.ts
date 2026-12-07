import mongoose, { Document, Model, Schema } from "mongoose";

export interface ISellerLocation {
    address: string;
    lat: number;
    lng: number;
}

export interface ISeller extends Document {
    name: string;
    shopName: string;
    email: string;
    phone: string;
    password: string;
    location: ISellerLocation;
    isActive: boolean;
    createdAt: Date;
    updatedAt: Date;
}

const sellerSchema = new Schema<ISeller>(
    {
        name: { type: String, required: true, trim: true },
        shopName: { type: String, default: "", trim: true },
        email: { type: String, required: true, unique: true, lowercase: true, trim: true },
        phone: { type: String, default: "", trim: true },
        password: { type: String, required: true },
        location: {
            address: { type: String, default: "Lazimpat Road, Kathmandu 44600", trim: true },
            lat: { type: Number, default: 27.7215 },
            lng: { type: Number, default: 85.3208 },
        },
        isActive: { type: Boolean, default: true },
    },
    { timestamps: true }
);

const Seller: Model<ISeller> = mongoose.models.seller || mongoose.model<ISeller>("seller", sellerSchema);

export default Seller;
