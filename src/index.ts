
import 'reflect-metadata';
import express from 'express';


import './config/env';
import { AppDataSource } from './config/data-source';
import { logger } from './utils/logger';
import compression from 'compression';


import {
    helmetMiddleware,
    corsMiddleware,
    apiLimiter
} from './middleware/security';

import { requestLoggingMiddleware } from './middleware/requestLogger';

import {
    errorHandler,
    notFoundHandler
} from './middleware/errorHandler';

import { userRoutes } from './routes/userRoutes';
import { healthRoutes } from './routes/healthRoutes';
import { authRoutes } from './routes/authRoutes';
import taskRoutes from './routes/taskRoutes';
import { EmailService } from './services/emailservice';

const app = express();
const port = Number(process.env.PORT) || 3000;
const environment = process.env.NODE_ENV || 'development';
app.set('trust proxy', 1);
app.use(compression());  // Compress all responses

// Security middleware
app.use(helmetMiddleware);
app.use(corsMiddleware);

// Body parsing
app.use(express.json({ limit: '10kb' }));
app.use(express.urlencoded({ extended: true }));

// Rate limiting and logging
app.use('/api/', apiLimiter);
app.use(requestLoggingMiddleware);

// Routes
app.use('/health', healthRoutes);
app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/tasks', taskRoutes);

// Error handling
app.use(notFoundHandler);
app.use(errorHandler);

// Start server
const startServer = async () => {
    try {
        // Initialize database
        await AppDataSource.initialize();

        logger.info('✅ Database connected successfully');

        // Run migrations in production
        if (environment === 'production') {
            await AppDataSource.runMigrations();
            logger.info('✅ Migrations executed');
        }

        // Start Express server
        const server = app.listen(port, () => {
            logger.info(`🚀 Server running on port ${port}`);
            logger.info(`📝 Environment: ${environment}`);
            logger.info(`🔗 Healthcheck: http://localhost:${port}/health`);
        });

        // Graceful shutdown
        const gracefulShutdown = async (signal: string) => {
            logger.info(`${signal} received. Starting graceful shutdown...`);

            server.close(async () => {
                try {
                    logger.info('HTTP server closed');

                    await AppDataSource.destroy();

                    logger.info('Database connection closed');
                    logger.info('✅ Graceful shutdown complete');

                    process.exit(0);
                } catch (error) {
                    logger.error('Error during graceful shutdown:', error);
                    process.exit(1);
                }
            });

            setTimeout(() => {
                logger.error('Forced shutdown due to timeout');
                process.exit(1);
            }, 10000);
        };

        process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
        process.on('SIGINT', () => gracefulShutdown('SIGINT'));

    } catch (error) {
        logger.error('❌ Failed to start server:', error);
        process.exit(1);
    }
};

startServer();
