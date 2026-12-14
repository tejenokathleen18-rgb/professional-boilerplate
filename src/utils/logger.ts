import winston from 'winston';
import path from 'path';

const logFormat = winston.format.combine(
    winston.format.timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }),
    winston.format.errors({ stack: true }),
    winston.format.metadata({ fillExcept: ['message', 'level', 'timestamp'] }),
    winston.format.json()
);

const consoleFormat = winston.format.combine(
    winston.format.colorize(),
    winston.format.timestamp({ format: 'HH:mm:ss' }),
    winston.format.printf(({ timestamp, level, message, metadata }) => {
        const meta = typeof metadata === 'object' && metadata !== null && Object.keys(metadata).length
            ? JSON.stringify(metadata)
            : '';
        return `timestamp[{level}]: ${message} ${meta}`;
    })
);

export const logger = winston.createLogger({
    level: process.env.NODE_ENV === 'production' ? 'info' : 'debug',
    format: logFormat,
    defaultMeta: { service: 'api' },
    transports: [
        new winston.transports.File({
            filename: path.join('logs', 'combined.log'),
            maxsize: 5242880,
            maxFiles: 5,
        }),
        new winston.transports.File({
            filename: path.join('logs', 'error.log'),
            level: 'error',
            maxsize: 5242880,
            maxFiles: 5,
        }),
    ],
    exitOnError: false,
});

if (process.env.NODE_ENV === 'development') {
    logger.add(new winston.transports.Console({
        format: consoleFormat,
    }));
}

export const createLogger = (context: string) => {
    return logger.child({ context });
};
