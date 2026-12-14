
import { Router } from 'express';
import { AuthController } from '../controllers/authController';
import { validate } from '../middleware/validate';
import { loginSchema } from '../dto/auth.dto';
import { asyncHandler } from '../utils/asyncHandler';
import { authMiddleware } from '../middleware/authMiddleware';
import { verificationRoutes } from './verificationRoutes';

export const authRoutes = Router();

// Email verification routes
authRoutes.use('/', verificationRoutes);

// POST /api/auth/login - Public
authRoutes.post(
  '/login',
  validate(loginSchema),
  asyncHandler(AuthController.login)
);

// GET /api/auth/me - Protected
authRoutes.get(
  '/me',
  authMiddleware,
  asyncHandler(AuthController.getMe)
);
