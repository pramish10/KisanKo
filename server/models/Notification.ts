import mongoose, { Document, Model, Schema } from "mongoose";

export type NotificationRole = "customer" | "seller" | "delivery";
export type NotificationType = "order" | "delivery" | "account" | "product" | "system";

export interface INotification extends Document {
    recipientRole: NotificationRole;
    recipientId: string; // specific account ID/email or "broadcast"
    title: string;
    message: string;
    type: NotificationType;
    link: string;
    isRead: boolean;
    readBy: string[];
    dismissedBy: string[];
    createdAt: Date;
    updatedAt: Date;
}

const notificationSchema = new Schema<INotification>(
    {
        recipientRole: {
            type: String,
            enum: ["customer", "seller", "delivery"],
            required: true,
            index: true,
        },
        recipientId: {
            type: String,
            required: true,
            index: true,
        },
        title: {
            type: String,
            required: true,
            trim: true,
        },
        message: {
            type: String,
            required: true,
            trim: true,
        },
        type: {
            type: String,
            enum: ["order", "delivery", "account", "product", "system"],
            default: "system",
        },
        link: {
            type: String,
            default: "",
        },
        isRead: {
            type: Boolean,
            default: false,
        },
        readBy: {
            type: [String],
            default: [],
        },
        dismissedBy: {
            type: [String],
            default: [],
        },
    },
    { timestamps: true }
);

notificationSchema.index({ recipientRole: 1, recipientId: 1, createdAt: -1 });

const Notification: Model<INotification> =
    mongoose.models.notification ||
    mongoose.model<INotification>("notification", notificationSchema);

export default Notification;
