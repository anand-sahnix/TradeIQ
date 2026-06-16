import { Request, Response, NextFunction } from 'express';
import { verifyAccessToken, JwtPayload } from '../lib/auth';
import { AuthError, ForbiddenError } from '../lib/errors';
import prisma from '../lib/prisma';

export interface AuthenticatedRequest extends Request {
  user?: JwtPayload & { id: string };
}

export const authenticate = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      throw new AuthError('No token provided');
    }

    const token = authHeader.split(' ')[1];
    const payload = verifyAccessToken(token);
    req.user = { ...payload, id: payload.userId };
    next();
  } catch (error) {
    next(new AuthError('Invalid or expired token'));
  }
};

export const requireAdmin = (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): void => {
  if (!req.user || !['ADMIN', 'SUPER_ADMIN'].includes(req.user.role)) {
    next(new ForbiddenError('Admin access required'));
    return;
  }
  next();
};

export const requireSubscription = (tier: 'PRO' | 'PREMIUM') => {
  return async (req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> => {
    try {
      const subscription = await prisma.subscription.findUnique({
        where: { userId: req.user!.userId },
        include: { plan: true },
      });
      if (!subscription || subscription.status !== 'ACTIVE') {
        throw new ForbiddenError('Active subscription required');
      }
      const planName = subscription.plan.name.toUpperCase();
      if (tier === 'PREMIUM' && planName !== 'PREMIUM') {
        throw new ForbiddenError('Premium subscription required');
      }
      next();
    } catch (error) {
      next(error);
    }
  };
};
