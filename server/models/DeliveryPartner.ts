import mongoose, { Document, Model, Schema } from "mongoose";

export interface IDeliveryPartnerLocation {
    address: string;
    lat: number;
    lng: number;
    updatedAt?: Date | null;
}

export interface IDeliveryPartner extends Document {
    name: string;
    email: string;
    phone: string;
    password: string;
    vehicleType: "bike" | "scooter" | "car";
    location: IDeliveryPartnerLocation;
    isActive: boolean;
    isAvailable: boolean;
    createdAt: Date;
    updatedAt: Date;
}

const deliveryPartnerSchema = new Schema<IDeliveryPartner>(
    {
        name: { type: String, required: true, trim: true },
        email: { type: String, required: true, unique: true, lowercase: true, trim: true },
        phone: { type: String, default: "", trim: true },
        password: { type: String, required: true },
        vehicleType: {
            type: String,
            enum: ["bike", "scooter", "car"],
            default: "bike",
        },
        location: {
            address: { type: String, default: "Kathmandu, Nepal", trim: true },
            lat: { type: Number, default: 27.7172 },
            lng: { type: Number, default: 85.324 },
            updatedAt: { type: Date, default: null },
        },
        isActive: { type: Boolean, default: true },
        isAvailable: { type: Boolean, default: true },
    },
    { timestamps: true }
);

const DeliveryPartner: Model<IDeliveryPartner> =
    mongoose.models.deliveryPartner ||
    mongoose.model<IDeliveryPartner>("deliveryPartner", deliveryPartnerSchema);

export default DeliveryPartner;
