import mongoose from "mongoose";

const connectDB = async (): Promise<void> => {
    try {
        mongoose.connection.on('connected', () => console.log("Database Connected"));
        await mongoose.connect(`${process.env.MONGODB_URI}/KisanKo`);
    } catch (error) {
        console.error(error instanceof Error ? error.message : error);
    }
};

export default connectDB;
