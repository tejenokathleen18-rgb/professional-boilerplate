import helmet from 'helmet';
import cors from 'cors';
import rateLimit from 'express-rate-limit';

const isProd = process.env.NODE_ENV === 'production';
const frontendUrl = process.env.FRONTEND_URL;

export const helmetMiddleware = helmet({
    contentSecurityPolicy: isProd ? undefined : false,
    crossOriginEmbedderPolicy: false,
});

export const corsMiddleware = cors({
   // In production, only allow your frontend domain
   origin: isProd
       ? frontendUrl ?? false  // e.g., 'https://your-app.vercel.app'
       : ['http://localhost:4200', 'http://localhost:3000'],
   credentials: true,
   methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
   allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With'],
});

export const apiLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 100,
    standardHeaders: true,
    legacyHeaders: false,
    message: {
        success: false,
        error: {
            code: 'RATE_LIMIT_EXCEEDED',
            message: 'Too many requests, please try again later',
        },
    },
});
