import mongoose, { Document, Model, Schema } from "mongoose";

export interface IProduct extends Document {
    name: string;
    description: string;
    price: number;
    originalPrice: number;
    image: string;
    category: string;
    unit: string;
    stock: number;
    inStock: boolean;
    isOrganic: boolean;
    rating: number;
    reviewCount: number;
    discount: number;
}

const productSchema = new Schema<IProduct>({
    name: { type: String, required: true },
    description: { type: String, required: true },
    price: { type: Number, required: true },
    originalPrice: { type: Number, default: 0 },
    image: { type: String, required: true },
    category: { type: String, required: true },
    unit: { type: String, required: true },
    stock: { type: Number, required: true, default: 0 },
    inStock: { type: Boolean, default: true },
    isOrganic: { type: Boolean, default: false },
    rating: { type: Number, default: 0 },
    reviewCount: { type: Number, default: 0 },
    discount: { type: Number, default: 0 },
}, { timestamps: true });

const Product: Model<IProduct> = mongoose.models.product || mongoose.model<IProduct>('product', productSchema);

export default Product;
