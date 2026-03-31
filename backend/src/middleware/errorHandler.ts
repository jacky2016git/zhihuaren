import { Request, Response, NextFunction } from 'express';
import { logger } from '../utils/logger';

// SECURITY: Sensitive fields that should never be logged
const SENSITIVE_FIELDS = ['password', 'password_hash', 'refreshToken', 'accessToken', 'token', 'secret', 'authorization', 'cookie', 'apiKey', 'apikey'];

function sanitizeObject(obj: any): any {
  if (obj === null || obj === undefined) return obj;
  if (typeof obj !== 'object') return obj;

  if (Array.isArray(obj)) {
    return obj.map(item => sanitizeObject(item));
  }

  const sanitized: any = {};
  for (const [key, value] of Object.entries(obj)) {
    if (SENSITIVE_FIELDS.includes(key.toLowerCase())) {
      sanitized[key] = '[REDACTED]';
    } else if (typeof value === 'object') {
      sanitized[key] = sanitizeObject(value);
    } else {
      sanitized[key] = value;
    }
  }
  return sanitized;
}

export class AppError extends Error {
  public code: number;
  public statusCode: number;
  public isOperational: boolean;

  constructor(code: number, message: string, statusCode: number = 400) {
    super(message);
    this.code = code;
    this.statusCode = statusCode;
    this.isOperational = true;

    Error.captureStackTrace(this, this.constructor);
  }
}

export class ValidationError extends AppError {
  public field: string;
  public detail: string;

  constructor(field: string, detail: string) {
    super(1001, 'Validation failed', 400);
    this.field = field;
    this.detail = detail;
  }
}

export class NotFoundError extends AppError {
  constructor(resource: string) {
    super(3000, `${resource} not found`, 404);
  }
}

export class UnauthorizedError extends AppError {
  constructor(message: string = 'Unauthorized') {
    super(1003, message, 401);
  }
}

export class ForbiddenError extends AppError {
  constructor(message: string = 'Forbidden') {
    super(1003, message, 403);
  }
}

export function errorHandler(
  err: Error | AppError,
  req: Request,
  res: Response,
  next: NextFunction
): void {
  // SECURITY: Sanitize request data before logging
  const sanitizedBody = sanitizeObject(req.body);
  const sanitizedQuery = sanitizeObject(req.query);
  const sanitizedHeaders = sanitizeObject(req.headers);

  logger.error('Error occurred:', {
    error: err.message,
    stack: process.env.NODE_ENV === 'development' ? err.stack : undefined,
    path: req.path,
    method: req.method,
    query: sanitizedQuery,
    body: sanitizedBody,
    headers: {
      ...sanitizedHeaders,
      authorization: req.headers.authorization ? '[PRESENT]' : undefined,
    },
  });

  if (err instanceof AppError) {
    res.status(err.statusCode).json({
      code: err.code,
      message: err.message,
      error: err instanceof ValidationError
        ? { field: (err as ValidationError).field, detail: (err as ValidationError).detail }
        : undefined,
      meta: {
        timestamp: new Date().toISOString(),
      },
    });
    return;
  }

  if (err.name === 'JsonWebTokenError') {
    res.status(401).json({
      code: 1003,
      message: 'Invalid token',
      meta: { timestamp: new Date().toISOString() },
    });
    return;
  }

  if (err.name === 'TokenExpiredError') {
    res.status(401).json({
      code: 1003,
      message: 'Token expired',
      meta: { timestamp: new Date().toISOString() },
    });
    return;
  }

  res.status(500).json({
    code: 2000,
    message: 'Internal server error',
    meta: {
      timestamp: new Date().toISOString(),
    },
  });
}
