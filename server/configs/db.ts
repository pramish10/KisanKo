import mongoose from "mongoose";

let cachedPromise: Promise<typeof mongoose> | null = null;

const connectDB = async (): Promise<void> => {
    if (mongoose.connection.readyState === 1) {
        return;
    }

    const mongoUri = process.env.MONGODB_URI?.trim().replace(/^["']|["']$/g, "");
    if (!mongoUri) {
        throw new Error("MONGODB_URI is not configured");
    }

    if (!cachedPromise) {
        mongoose.connection.once('connected', () => console.log("Database Connected"));
        cachedPromise = mongoose.connect(mongoUri, {
            dbName: "KisanKo",
            serverSelectionTimeoutMS: 10000,
        }).catch((error) => {
            cachedPromise = null;
            throw error;
        });
    }

    await cachedPromise;
};

export default connectDB;
