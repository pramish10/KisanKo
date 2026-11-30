import mongoose, { Document, Model, Schema } from "mongoose";

export interface ISeller extends Document {
    name: string;
    shopName: string;
    email: string;
    phone: string;
    password: string;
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
        isActive: { type: Boolean, default: true },
    },
    { timestamps: true }
);

const Seller: Model<ISeller> = mongoose.models.seller || mongoose.model<ISeller>("seller", sellerSchema);

export default Seller;
