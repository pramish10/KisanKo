import "dotenv/config";
import cookieParser from 'cookie-parser';
import express, { Request, Response } from 'express';
import cors from 'cors';
import connectDB from './configs/db.js';
import userRouter from './routes/userRoute.js';

const app = express();
const port = process.env.PORT || 4000;

await connectDB();

// Allow multiple origins
const allowedOrigins: string[] = ['http://localhost:5173'];

// Middleware configuration
app.use(express.json());
app.use(cookieParser());
app.use(cors({ origin: allowedOrigins, credentials: true }));

app.get('/', (_req: Request, res: Response) => {
    res.send('API is Working');
});
app.use('/api/user', userRouter);

app.listen(port, (err?: Error) => {
    if (err) {
        console.error('Failed to start server:', err);
        process.exit(1);
    }
    console.log(`Server is running on http://localhost:${port}`);
});
