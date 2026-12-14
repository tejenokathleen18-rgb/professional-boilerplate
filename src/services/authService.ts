
import jwt from 'jsonwebtoken';
import bcrypt from 'bcrypt';
import { AppDataSource } from '../config/data-source';
import { User } from '../entities/User';
import { UnauthorizedError } from '../utils/errors';
import { createLogger } from '../utils/logger';

const logger = createLogger('AuthService');
const userRepository = AppDataSource.getRepository(User);

function getJwtSecret(): string {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    throw new Error('JWT_SECRET is not configured');
  }
  return secret;
}

interface LoginInput {
  email: string;
  password: string;
}

interface TokenPayload {
  userId: number;
  email: string;
}


interface AuthResponse {
  token: string;
  user: {
    id: number;
    email: string;
    name: string;
    role: 'admin' | 'user';
    isActive: boolean;
    isVerified: boolean;
    createdAt: Date;
  };
}


export class AuthService {

  /**
   * Login user and generate JWT token
   */
  static async login(input: LoginInput): Promise<AuthResponse> {
    const { email, password } = input;

    // 1. Find user
    const user = await userRepository.findOne({
      where: { email },
      select: {
        id: true,
        email: true,
        name: true,
        password: true,
        isActive: true,
        isVerified: true,
        role: true,
      },
    });

    if (!user) {
      logger.warn('Login attempt with non-existent email', { email });
      throw new UnauthorizedError('Invalid email or password');
    }

    // 2. Check password
    const isPasswordValid = await bcrypt.compare(
      password,
      user.password
    );

    if (!isPasswordValid) {
      logger.warn('Login attempt with wrong password', { email });
      throw new UnauthorizedError('Invalid email or password');
    }

    // 3. Check account status
    if (!user.isActive) {
      logger.warn('Login attempt for inactive account', { email });
      throw new UnauthorizedError('Account is deactivated');
    }

    // 4. Check email verification
    if (!user.isVerified) {
      logger.warn('Login attempt for unverified account', { email });

      throw new UnauthorizedError(
        'Please verify your email address before logging in. Check your inbox for the verification link.'
      );
    }

    // 5. Generate JWT token
    const tokenPayload: TokenPayload = {
      userId: user.id,
      email: user.email,
    };

    const token = jwt.sign(
      tokenPayload,
      getJwtSecret(),
      {
        expiresIn: (process.env.JWT_EXPIRES_IN || '1h') as jwt.SignOptions['expiresIn'],
      }
    );

    logger.info('User logged in successfully', {
      userId: user.id,
      email,
    });

    // 6. Return response
    return {
      token,
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role,
        isActive: user.isActive,
        isVerified: user.isVerified,
        createdAt: user.createdAt,
      },
    };
  }

  /**
   * Verify JWT token
   */
  static async verifyToken(token: string): Promise<TokenPayload> {
    try {
      const decoded = jwt.verify(
        token,
        getJwtSecret()
      ) as TokenPayload;

      return decoded;

    } catch (error: unknown) {
      if (error instanceof Error && error.name === 'TokenExpiredError') {
        throw new UnauthorizedError('Token has expired');
      }

      if (error instanceof Error && error.name === 'JsonWebTokenError') {
        throw new UnauthorizedError('Invalid token');
      }

      throw new UnauthorizedError('Authentication failed');
    }
  }

  /**
   * Get current user from JWT token
   */
  static async getUserFromToken(token: string): Promise<User> {
    const decoded = await this.verifyToken(token);

    const user = await userRepository.findOne({
      where: { id: decoded.userId },
      
select: {
  id: true,
  email: true,
  name: true,
  password: true,
  isActive: true,
  isVerified: true,
  role: true,
  createdAt: true,
},

    });

    if (!user) {
      throw new UnauthorizedError('User not found');
    }

    if (!user.isActive) {
      throw new UnauthorizedError('Account is deactivated');
    }

    if (!user.isVerified) {
      throw new UnauthorizedError('Email address is not verified');
    }

    return user;
  }
}
