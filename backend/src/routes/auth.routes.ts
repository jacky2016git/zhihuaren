import { Router, Request, Response, NextFunction } from 'express';
import * as bcrypt from 'bcryptjs';
import * as jwt from 'jsonwebtoken';
import { v4 as uuidv4 } from 'uuid';
import { query, queryOne, execute } from '../config/database';
import { sendSuccess, sendError } from '../utils/response';
import { ValidationError, AppError } from '../middleware/errorHandler';
import { authenticate, AuthenticatedRequest } from '../middleware/auth';

const router = Router();

const JWT_SECRET = process.env.JWT_SECRET || 'your-super-secret-jwt-key';
const JWT_ACCESS_EXPIRES_IN = process.env.JWT_ACCESS_EXPIRES_IN || '2h';
const JWT_REFRESH_EXPIRES_IN = process.env.JWT_REFRESH_EXPIRES_IN || '30d';

function generateTokens(userId: string, email: string) {
  const accessToken = jwt.sign(
    { userId, email },
    JWT_SECRET,
    { expiresIn: JWT_ACCESS_EXPIRES_IN }
  );

  const refreshToken = jwt.sign(
    { userId, email, type: 'refresh' },
    JWT_SECRET,
    { expiresIn: JWT_REFRESH_EXPIRES_IN }
  );

  return { accessToken, refreshToken };
}

router.post('/register', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { email, password, nickname, agreeTerms } = req.body;

    if (!email || !password || !nickname) {
      throw new ValidationError('required', 'Email, password and nickname are required');
    }

    if (!agreeTerms) {
      throw new ValidationError('agreeTerms', 'You must agree to the terms');
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      throw new ValidationError('email', 'Invalid email format');
    }

    if (password.length < 8) {
      throw new ValidationError('password', 'Password must be at least 8 characters');
    }

    const existingUser = await queryOne<any>(
      'SELECT user_id FROM users WHERE email = $1 AND deleted_at IS NULL',
      [email]
    );

    if (existingUser) {
      throw new ValidationError('email', 'Email already registered');
    }

    const passwordHash = await bcrypt.hash(password, 12);
    const userId = uuidv4();
    const settings = {
      notifications: { irrigation: true, fertilization: true, alert: true, marketing: false },
      units: { temperature: 'celsius', length: 'cm' },
      timezone: 'Asia/Shanghai',
    };

    await execute(
      `INSERT INTO users (user_id, email, password_hash, nickname, settings)
       VALUES ($1, $2, $3, $4, $5)`,
      [userId, email, passwordHash, nickname, JSON.stringify(settings)]
    );

    const { accessToken, refreshToken } = generateTokens(userId, email);

    await execute(
      `INSERT INTO user_sessions (session_id, user_id, refresh_token_hash, expires_at)
       VALUES ($1, $2, $3, NOW() + INTERVAL '30 days')`,
      [uuidv4(), userId, await bcrypt.hash(refreshToken, 10)]
    );

    sendSuccess(res, {
      userId,
      email,
      nickname,
      accessToken,
      refreshToken,
      expiresIn: 7200,
    }, 'Registration successful');
  } catch (error) {
    next(error);
  }
});

router.post('/login', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      throw new ValidationError('required', 'Email and password are required');
    }

    const user = await queryOne<any>(
      'SELECT * FROM users WHERE email = $1 AND deleted_at IS NULL',
      [email]
    );

    if (!user) {
      throw new AppError(1003, 'Invalid email or password', 401);
    }

    const isValidPassword = await bcrypt.compare(password, user.password_hash);
    if (!isValidPassword) {
      throw new AppError(1003, 'Invalid email or password', 401);
    }

    const { accessToken, refreshToken } = generateTokens(user.user_id, user.email);

    await execute(
      `INSERT INTO user_sessions (session_id, user_id, refresh_token_hash, expires_at)
       VALUES ($1, $2, $3, NOW() + INTERVAL '30 days')`,
      [uuidv4(), user.user_id, await bcrypt.hash(refreshToken, 10)]
    );

    sendSuccess(res, {
      userId: user.user_id,
      email: user.email,
      nickname: user.nickname,
      avatar: user.avatar,
      accessToken,
      refreshToken,
      expiresIn: 7200,
    }, 'Login successful');
  } catch (error) {
    next(error);
  }
});

router.post('/refresh', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { refreshToken } = req.body;

    if (!refreshToken) {
      throw new ValidationError('refreshToken', 'Refresh token is required');
    }

    const decoded = jwt.verify(refreshToken, JWT_SECRET) as any;

    if (decoded.type !== 'refresh') {
      throw new AppError(1003, 'Invalid refresh token', 401);
    }

    const session = await queryOne<any>(
      `SELECT s.*, u.email FROM user_sessions s
       JOIN users u ON s.user_id = u.user_id
       WHERE s.user_id = $1 AND s.expires_at > NOW()
       ORDER BY s.created_at DESC LIMIT 1`,
      [decoded.userId]
    );

    if (!session) {
      throw new AppError(1003, 'Session expired or invalid', 401);
    }

    const tokens = generateTokens(decoded.userId, decoded.email);

    await execute(
      `UPDATE user_sessions SET refresh_token_hash = $1 WHERE session_id = $2`,
      [await bcrypt.hash(tokens.refreshToken, 10), session.session_id]
    );

    sendSuccess(res, {
      accessToken: tokens.accessToken,
      refreshToken: tokens.refreshToken,
      expiresIn: 7200,
    });
  } catch (error) {
    if (error instanceof jwt.JsonWebTokenError) {
      next(new AppError(1003, 'Invalid refresh token', 401));
    } else if (error instanceof jwt.TokenExpiredError) {
      next(new AppError(1003, 'Refresh token expired', 401));
    } else {
      next(error);
    }
  }
});

router.post('/logout', authenticate, async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const userId = req.user!.userId;

    await execute(
      'DELETE FROM user_sessions WHERE user_id = $1',
      [userId]
    );

    sendSuccess(res, null, 'Logout successful');
  } catch (error) {
    next(error);
  }
});

export default router;
