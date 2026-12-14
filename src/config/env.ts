
import * as dotenv from 'dotenv';
import Joi from 'joi';
import { env } from 'process';

dotenv.config();

const envSchema = Joi.object({
   NODE_ENV: Joi.string()
       .valid('development', 'production', 'test')
       .default('development'),
   PORT: Joi.number().default(3000),
  
   // Database - production will use cloud database
   DB_HOST: Joi.string().required(),
   DB_PORT: Joi.number().default(3306),
   DB_USERNAME: Joi.string().required(),
   DB_PASSWORD: Joi.string().required(),
   DB_DATABASE: Joi.string().required(),
   DB_SSL: Joi.boolean().default(false),  // Enable SSL for cloud databases
  
   // JWT - stronger secret for production
   JWT_SECRET: Joi.string().min(32).required(),
   JWT_EXPIRES_IN: Joi.string().default('24h'),
  
   // Frontend URL - production domain
   FRONTEND_URL: Joi.string().uri().required(),
  
   // Email - production SMTP service
   SMTP_HOST: Joi.string().required(),
   SMTP_PORT: Joi.number().default(587),
   SMTP_USER: Joi.string().required(),
   SMTP_PASS: Joi.string().required(),
   EMAIL_FROM: Joi.string().email().required(),
}).unknown();


// ... rest of validation ...


export const config = {
   // ... existing config ...
  
   db: {
       host: env.DB_HOST,
       port: env.DB_PORT,
       username: env.DB_USERNAME,
       password: env.DB_PASSWORD,
       database: env.DB_DATABASE,
       ssl: env.DB_SSL,  // Add SSL support
   },
};
