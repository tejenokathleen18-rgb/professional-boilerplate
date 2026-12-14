
import 'reflect-metadata';
import { DataSource } from 'typeorm';
import path from 'path';

import { config } from './env';
import { User } from '../entities/User';
import { Task } from '../entities/Task';

export const AppDataSource = new DataSource({
   type: 'mysql',
   host: config.db.host,
    port: config.db.port ? Number(config.db.port) : undefined,
   username: config.db.username,
   password: config.db.password,
   database: config.db.database,
  
   // SSL for cloud databases
   ssl: config.db.ssl ? { rejectUnauthorized: false } : undefined,
  
   entities: [User],
  
   // CRITICAL: Never use synchronize in production!
   synchronize: false,
   migrations: [path.join(__dirname, '../migrations/*.{ts,js}')],
  
   // Logging - only errors in production
    logging: process.env.NODE_ENV === 'development' ? ['error', 'warn', 'info'] : ['error'],
  
   // Connection pool
   extra: {
    connectionLimit: process.env.NODE_ENV === 'production' ? 20 : 5,
   },
});
