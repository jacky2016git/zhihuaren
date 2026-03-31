import { Request, Response, NextFunction } from 'express';
import * as jwt from 'jsonwebtoken';
import { queryOne } from '../config/database';
import { UnauthorizedError } from './errorHandler';
import { JWT_SECRET } from '../config/constants';

export interface JwtPayload {
  userId: string;
  email: string;
  role?: string;
  iat: number;
  exp: number;
}

export interface AuthenticatedRequest extends Request {
  user?: {
    userId: string;
    email: string;
    role?: string;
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

    // SECURITY: Explicitly specify algorithm to prevent algorithm confusion attacks
    const decoded = jwt.verify(token, JWT_SECRET, { algorithms: ['HS256'] }) as JwtPayload;

    const user = await queryOne<any>(
      'SELECT user_id, email, role FROM users WHERE user_id = $1 AND deleted_at IS NULL',
      [decoded.userId]
    );

    if (!user) {
      throw new UnauthorizedError('User not found');
    }

    req.user = {
      userId: user.user_id,
      email: user.email,
      role: user.role,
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

// SECURITY: Fixed authorize middleware - properly extracts and checks roles
export function authorize(...roles: string[]) {
  return (req: AuthenticatedRequest, res: Response, next: NextFunction): void => {
    if (!req.user) {
      res.status(401).json({
        code: 401,
        message: 'Authentication required',
      });
      return;
    }

    if (roles.length > 0) {
      const userRole = req.user.role;
      if (!userRole || !roles.includes(userRole)) {
        res.status(403).json({
          code: 403,
          message: 'Insufficient permissions',
        });
        return;
      }
    }

    next();
  };
}
