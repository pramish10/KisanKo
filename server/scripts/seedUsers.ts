import "dotenv/config";
import bcrypt from "bcryptjs";
import mongoose from "mongoose";
import connectDB from "../configs/db.js";
import User from "../models/User.js";

const testCustomerEmail = (process.env.TEST_CUSTOMER_EMAIL || "customer@kisanko.com").trim().toLowerCase();
const testCustomerPassword = process.env.TEST_CUSTOMER_PASSWORD || process.env.SELLER_PASSWORD || "kisanko123";

const seedUsers = async (): Promise<void> => {
    try {
        await connectDB();

        const hashedPassword = await bcrypt.hash(testCustomerPassword, 10);

        const existingUser = await User.findOne({ email: testCustomerEmail });

        if (existingUser) {
            existingUser.password = hashedPassword;
            await existingUser.save();
            console.log(`Updated test customer account: ${testCustomerEmail}`);
        } else {
            await User.create({
                name: "Test Customer",
                email: testCustomerEmail,
                password: hashedPassword,
                cartItems: {},
            });
            console.log(`Created test customer account: ${testCustomerEmail}`);
        }
    } catch (error) {
        console.error("Failed to seed test customer:", error);
        process.exitCode = 1;
    } finally {
        await mongoose.disconnect();
    }
};

seedUsers();
