import mongoose, { Document, Model, Schema } from "mongoose";

export interface IAddress extends Document {
    userId: string;
    label: string;
    address: string;
    city: string;
    state: string;
    zip: string;
    isDefault: boolean;
    lat: number;
    lng: number;
}

const addressSchema = new Schema<IAddress>({
    userId: { type: String, required: true },
    label: { type: String, default: 'Home' },
    address: { type: String, required: true },
    city: { type: String, required: true },
    state: { type: String, required: true },
    zip: { type: String, required: true },
    isDefault: { type: Boolean, default: false },
    lat: { type: Number, default: 27.7172 },
    lng: { type: Number, default: 85.324 },
});

const Address: Model<IAddress> = mongoose.models.address || mongoose.model<IAddress>('address', addressSchema);

export default Address;
