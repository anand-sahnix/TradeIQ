import { Request, Response } from 'express';
import prisma from '../lib/prisma';
import {
  hashPassword,
  comparePasswords,
  generateAccessToken,
  generateRefreshToken,
  verifyRefreshToken,
  generateResetToken,
} from '../lib/auth';
import { AuthError, ConflictError, NotFoundError, ValidationError } from '../lib/errors';
import { AuthenticatedRequest } from '../middleware/auth';

// ─── Register ────────────────────────────────────────────────────────────────
export const register = async (req: Request, res: Response): Promise<void> => {
  const { name, email, password } = req.body;

  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) throw new ConflictError('Email already registered');

  const passwordHash = await hashPassword(password);

  const user = await prisma.user.create({
    data: {
      name,
      email,
      passwordHash,
      profile: { create: {} },
      subscription: {
        create: {
          planId: await getFreePlanId(),
          status: 'ACTIVE',
          startDate: new Date(),
        },
      },
    },
    select: { id: true, name: true, email: true, role: true, createdAt: true },
  });

  const payload = { userId: user.id, email: user.email, role: user.role };
  const accessToken = generateAccessToken(payload);
  const refreshToken = generateRefreshToken(payload);

  await prisma.refreshToken.create({
    data: {
      userId: user.id,
      token: refreshToken,
      expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
    },
  });

  res.status(201).json({
    success: true,
    message: 'Account created successfully',
    data: { user, accessToken, refreshToken },
  });
};

// ─── Login ───────────────────────────────────────────────────────────────────
export const login = async (req: Request, res: Response): Promise<void> => {
  const { email, password } = req.body;

  const user = await prisma.user.findUnique({
    where: { email },
    select: { id: true, name: true, email: true, role: true, passwordHash: true },
  });

  if (!user || !user.passwordHash) throw new AuthError('Invalid email or password');

  const isValid = await comparePasswords(password, user.passwordHash);
  if (!isValid) throw new AuthError('Invalid email or password');

  const payload = { userId: user.id, email: user.email, role: user.role };
  const accessToken = generateAccessToken(payload);
  const refreshToken = generateRefreshToken(payload);

  await prisma.refreshToken.create({
    data: {
      userId: user.id,
      token: refreshToken,
      expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
    },
  });

  const { passwordHash: _, ...userWithoutPassword } = user;

  res.json({
    success: true,
    message: 'Login successful',
    data: { user: userWithoutPassword, accessToken, refreshToken },
  });
};

// ─── Refresh Token ───────────────────────────────────────────────────────────
export const refreshToken = async (req: Request, res: Response): Promise<void> => {
  const { refreshToken: token } = req.body;
  if (!token) throw new AuthError('Refresh token required');

  const payload = verifyRefreshToken(token);

  const storedToken = await prisma.refreshToken.findUnique({ where: { token } });
  if (!storedToken || storedToken.expiresAt < new Date()) {
    throw new AuthError('Invalid or expired refresh token');
  }

  await prisma.refreshToken.delete({ where: { token } });

  const newAccessToken = generateAccessToken({
    userId: payload.userId,
    email: payload.email,
    role: payload.role,
  });
  const newRefreshToken = generateRefreshToken({
    userId: payload.userId,
    email: payload.email,
    role: payload.role,
  });

  await prisma.refreshToken.create({
    data: {
      userId: payload.userId,
      token: newRefreshToken,
      expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
    },
  });

  res.json({
    success: true,
    data: { accessToken: newAccessToken, refreshToken: newRefreshToken },
  });
};

// ─── Logout ──────────────────────────────────────────────────────────────────
export const logout = async (req: Request, res: Response): Promise<void> => {
  const { refreshToken: token } = req.body;
  if (token) {
    await prisma.refreshToken.deleteMany({ where: { token } });
  }
  res.json({ success: true, message: 'Logged out successfully' });
};

// ─── Get Profile ─────────────────────────────────────────────────────────────
export const getProfile = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  const user = await prisma.user.findUnique({
    where: { id: req.user!.userId },
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      avatarUrl: true,
      createdAt: true,
      profile: true,
      subscription: { include: { plan: true } },
    },
  });

  if (!user) throw new NotFoundError('User');

  res.json({ success: true, data: user });
};

// ─── Update Profile ───────────────────────────────────────────────────────────
export const updateProfile = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  const { name, avatarUrl, ...profileData } = req.body;

  const user = await prisma.user.update({
    where: { id: req.user!.userId },
    data: {
      ...(name && { name }),
      ...(avatarUrl && { avatarUrl }),
      profile: { update: profileData },
    },
    select: {
      id: true, name: true, email: true, role: true, avatarUrl: true,
      profile: true,
    },
  });

  res.json({ success: true, data: user });
};

// ─── Helper ───────────────────────────────────────────────────────────────────
async function getFreePlanId(): Promise<string> {
  let plan = await prisma.subscriptionPlan.findUnique({ where: { name: 'free' } });
  if (!plan) {
    plan = await prisma.subscriptionPlan.create({
      data: {
        name: 'free',
        displayName: 'Free',
        price: 0,
        billingCycle: 'MONTHLY',
        tradeLimit: 50,
        features: { trades: 50, analytics: 'basic', ai: false, reports: false },
      },
    });
  }
  return plan.id;
}
