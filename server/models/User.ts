import mongoose, { Document, Model, Schema } from "mongoose";

export interface IUser extends Document {
    name: string;
    email: string;
    password: string;
    phone?: string;
    cartItems: Record<string, number>;
    isActive: boolean;
    createdAt?: Date;
    updatedAt?: Date;
}

const userSchema = new Schema<IUser>({
    name: { type: String, required: true },
    email: { type: String, required: true, unique: true },
    password: { type: String, required: true },
    phone: { type: String, default: "" },
    cartItems: { type: Object, default: {} },
    isActive: { type: Boolean, default: true },
}, { minimize: false, timestamps: true });

const User: Model<IUser> = mongoose.models.user || mongoose.model<IUser>('user', userSchema);

export default User;
