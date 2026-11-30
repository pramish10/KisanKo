import mongoose, { Document, Model, Schema } from "mongoose";

export interface IDeliveryPartner extends Document {
    name: string;
    email: string;
    phone: string;
    password: string;
    vehicleType: "bike" | "scooter" | "car";
    isActive: boolean;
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
        isActive: { type: Boolean, default: true },
    },
    { timestamps: true }
);

const DeliveryPartner: Model<IDeliveryPartner> =
    mongoose.models.deliveryPartner ||
    mongoose.model<IDeliveryPartner>("deliveryPartner", deliveryPartnerSchema);

export default DeliveryPartner;
