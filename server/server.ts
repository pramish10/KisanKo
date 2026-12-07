import "dotenv/config";
import cookieParser from 'cookie-parser';
import express, { NextFunction, Request, Response } from 'express';
import cors from 'cors';
import connectDB from './configs/db.js';
import connectCloudinary from './configs/cloudinary.js';
import userRouter from './routes/userRoute.js';
import sellerRouter from './routes/sellerRoute.js';
import deliveryRouter from './routes/deliveryRoute.js';
import adminRouter from './routes/adminRoute.js';
import productRouter from './routes/productRoute.js';
import cartRouter from './routes/cartRoute.js';
import addressRouter from './routes/addressRoute.js';
import orderRouter from './routes/orderRoute.js';
import notificationRouter from './routes/notificationRoute.js';
import { stripeWebhooks } from './controllers/orderController.js';

const app = express();
const port = process.env.PORT || 4000;

app.set('trust proxy', 1);

connectCloudinary();

// Allow multiple origins
const envOrigins = (process.env.FRONTEND_URL || '')
    .split(',')
    .map((origin) => origin.trim().replace(/^["']|["']$/g, '').replace(/\/+$/, ''))
    .filter(Boolean);

const allowedOrigins: string[] = [
    'http://localhost:5173',
    'https://kisan-ko.vercel.app',
    ...envOrigins,
];

const ensureDatabaseConnection = async (_req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
        await connectDB();
        next();
    } catch (error) {
        const message = error instanceof Error ? error.message : 'Database connection failed';
        console.error('Database connection error:', message);
        res.status(500).json({ success: false, message });
    }
};

// CORS before routes and parsers so error responses still include CORS headers
app.use(cors({ origin: allowedOrigins, credentials: true }));

app.post('/stripe', express.raw({ type: 'application/json' }), ensureDatabaseConnection, stripeWebhooks);

// Middleware configuration
app.use(express.json());
app.use(cookieParser());

app.get('/', (_req: Request, res: Response) => {
    res.send('API is Working');
});

app.use('/api', ensureDatabaseConnection);
app.use('/api/user', userRouter);
app.use('/api/seller', sellerRouter);
app.use('/api/delivery', deliveryRouter);
app.use('/api/admin', adminRouter);
app.use('/api/product', productRouter);
app.use('/api/cart', cartRouter);
app.use('/api/address', addressRouter);
app.use('/api/order', orderRouter);
app.use('/api/notification', notificationRouter);

if (!process.env.VERCEL) {
    connectDB()
        .then(() => {
            app.listen(port, (err?: Error) => {
                if (err) {
                    console.error('Failed to start server:', err);
                    process.exit(1);
                }
                console.log(`Server is running on http://localhost:${port}`);
            });
        })
        .catch((error) => {
            console.error('Failed to connect to database:', error);
            process.exit(1);
        });
}

export default app;
