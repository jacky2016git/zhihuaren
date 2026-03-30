import { Request, Response, NextFunction } from 'express';
import * as jwt from 'jsonwebtoken';
import { queryOne } from '../config/database';
import { UnauthorizedError } from './errorHandler';
import { logger } from '../utils/logger';

export interface JwtPayload {
  userId: string;
  email: string;
  iat: number;
  exp: number;
}

export interface AuthenticatedRequest extends Request {
  user?: {
    userId: string;
    email: string;
  };
}

export async function authenticate(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader) {
      throw new UnauthorizedError('No authorization header provided');
    }

    if (!authHeader.startsWith('Bearer ')) {
      throw new UnauthorizedError('Invalid authorization header format');
    }

    const token = authHeader.substring(7);

    if (!token) {
      throw new UnauthorizedError('No token provided');
    }

    const secret = process.env.JWT_SECRET || 'your-super-secret-jwt-key';
    const decoded = jwt.verify(token, secret) as JwtPayload;

    const user = await queryOne<any>(
      'SELECT user_id, email FROM users WHERE user_id = $1 AND deleted_at IS NULL',
      [decoded.userId]
    );

    if (!user) {
      throw new UnauthorizedError('User not found');
    }

    req.user = {
      userId: user.user_id,
      email: user.email,
    };

    next();
  } catch (error) {
    if (error instanceof jwt.JsonWebTokenError) {
      next(new UnauthorizedError('Invalid token'));
    } else if (error instanceof jwt.TokenExpiredError) {
      next(new UnauthorizedError('Token expired'));
    } else {
      next(error);
    }
  }
}

export function authorize(...roles: string[]) {
  return (req: AuthenticatedRequest, res: Response, next: NextFunction): void => {
    if (!req.user) {
      next(new UnauthorizedError('Not authenticated'));
      return;
    }

    if (roles.length > 0) {
      const userRole = (req as any).userRole;
      if (!userRole || !roles.includes(userRole)) {
        res.status(403).json({
          code: 1003,
          message: 'Insufficient permissions',
          meta: { timestamp: new Date().toISOString() },
        });
        return;
      }
    }

    next();
  };
}
