import { Router, Response, NextFunction } from 'express';
import { queryOne, execute } from '../config/database';
import { sendSuccess } from '../utils/response';
import { authenticate, AuthenticatedRequest } from '../middleware/auth';
import { NotFoundError } from '../middleware/errorHandler';

const router = Router();

router.get('/me', authenticate, async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const userId = req.user!.userId;

    const user = await queryOne<any>(
      `SELECT user_id, email, nickname, avatar, phone, settings, created_at
       FROM users WHERE user_id = $1 AND deleted_at IS NULL`,
      [userId]
    );

    if (!user) {
      throw new NotFoundError('User');
    }

    const maskedPhone = user.phone
      ? user.phone.replace(/(\d{3})\d{4}(\d{4})/, '$1****$2')
      : null;

    sendSuccess(res, {
      userId: user.user_id,
      email: user.email,
      nickname: user.nickname,
      avatar: user.avatar,
      phone: maskedPhone,
      createdAt: user.created_at,
      settings: user.settings,
    });
  } catch (error) {
    next(error);
  }
});

router.patch('/me', authenticate, async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const userId = req.user!.userId;
    const { nickname, avatar, phone, settings } = req.body;

    const updates: string[] = [];
    const values: any[] = [];
    let paramIndex = 1;

    if (nickname !== undefined) {
      updates.push(`nickname = $${paramIndex++}`);
      values.push(nickname);
    }

    if (avatar !== undefined) {
      updates.push(`avatar = $${paramIndex++}`);
      values.push(avatar);
    }

    if (phone !== undefined) {
      updates.push(`phone = $${paramIndex++}`);
      values.push(phone);
    }

    if (settings !== undefined) {
      updates.push(`settings = $${paramIndex++}`);
      values.push(JSON.stringify(settings));
    }

    if (updates.length === 0) {
      sendSuccess(res, null, 'No changes made');
      return;
    }

    updates.push(`updated_at = NOW()`);
    values.push(userId);

    await execute(
      `UPDATE users SET ${updates.join(', ')} WHERE user_id = $${paramIndex}`,
      values
    );

    const user = await queryOne<any>(
      `SELECT user_id, email, nickname, avatar, phone, settings
       FROM users WHERE user_id = $1`,
      [userId]
    );

    const maskedPhone = user.phone
      ? user.phone.replace(/(\d{3})\d{4}(\d{4})/, '$1****$2')
      : null;

    sendSuccess(res, {
      userId: user.user_id,
      nickname: user.nickname,
      avatar: user.avatar,
      phone: maskedPhone,
      settings: user.settings,
    }, 'Profile updated');
  } catch (error) {
    next(error);
  }
});

export default router;
