import { Request, Response } from 'express';
import { User } from '../models/User';
import { RefreshToken } from '../models/RefreshToken';
import {
  hashPassword, comparePasswords,
  generateAccessToken, generateRefreshToken, verifyRefreshToken,
} from '../lib/auth';
import { AuthError, ConflictError, NotFoundError } from '../lib/errors';
import { AuthenticatedRequest } from '../middleware/auth';

const REFRESH_TTL = 7 * 24 * 60 * 60 * 1000; // 7 days

// ─── Register ─────────────────────────────────────────────────────────────────
export const register = async (req: Request, res: Response): Promise<void> => {
  const { name, email, password } = req.body;

  const existing = await User.findOne({ email: email.toLowerCase() });
  if (existing) throw new ConflictError('Email already registered');

  const passwordHash = await hashPassword(password);

  const user = await User.create({
    name,
    email,
    passwordHash,
    profile: {},
    subscription: { plan: 'free', status: 'ACTIVE', startDate: new Date(), tradeLimit: 50 },
  });

  const payload = { userId: user._id.toString(), email: user.email, role: user.role };
  const accessToken = generateAccessToken(payload);
  const refreshToken = generateRefreshToken(payload);

  await RefreshToken.create({
    userId: user._id,
    token: refreshToken,
    expiresAt: new Date(Date.now() + REFRESH_TTL),
  });

  res.status(201).json({
    success: true,
    message: 'Account created successfully',
    data: {
      user: { id: user._id, name: user.name, email: user.email, role: user.role },
      accessToken,
      refreshToken,
    },
  });
};

// ─── Login ────────────────────────────────────────────────────────────────────
export const login = async (req: Request, res: Response): Promise<void> => {
  const { email, password } = req.body;

  const user = await User.findOne({ email: email.toLowerCase() }).select('+passwordHash');
  if (!user || !user.passwordHash) throw new AuthError('Invalid email or password');

  const isValid = await comparePasswords(password, user.passwordHash);
  if (!isValid) throw new AuthError('Invalid email or password');

  const payload = { userId: user._id.toString(), email: user.email, role: user.role };
  const accessToken = generateAccessToken(payload);
  const refreshToken = generateRefreshToken(payload);

  await RefreshToken.create({
    userId: user._id,
    token: refreshToken,
    expiresAt: new Date(Date.now() + REFRESH_TTL),
  });

  res.json({
    success: true,
    message: 'Login successful',
    data: {
      user: { id: user._id, name: user.name, email: user.email, role: user.role, subscription: user.subscription, avatarUrl: user.avatarUrl },
      accessToken,
      refreshToken,
    },
  });
};

// ─── Refresh Token ────────────────────────────────────────────────────────────
export const refreshToken = async (req: Request, res: Response): Promise<void> => {
  const { refreshToken: token } = req.body;
  if (!token) throw new AuthError('Refresh token required');

  const payload = verifyRefreshToken(token);

  const stored = await RefreshToken.findOne({ token });
  if (!stored || stored.expiresAt < new Date()) throw new AuthError('Invalid or expired refresh token');

  await RefreshToken.deleteOne({ token });

  const newPayload = { userId: payload.userId, email: payload.email, role: payload.role };
  const newAccessToken = generateAccessToken(newPayload);
  const newRefreshToken = generateRefreshToken(newPayload);

  await RefreshToken.create({
    userId: payload.userId,
    token: newRefreshToken,
    expiresAt: new Date(Date.now() + REFRESH_TTL),
  });

  res.json({ success: true, data: { accessToken: newAccessToken, refreshToken: newRefreshToken } });
};

// ─── Logout ───────────────────────────────────────────────────────────────────
export const logout = async (req: Request, res: Response): Promise<void> => {
  const { refreshToken: token } = req.body;
  if (token) await RefreshToken.deleteOne({ token });
  res.json({ success: true, message: 'Logged out successfully' });
};

// ─── Get Profile ──────────────────────────────────────────────────────────────
export const getProfile = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  const user = await User.findById(req.user!.userId).select('-passwordHash');
  if (!user) throw new NotFoundError('User');
  res.json({ success: true, data: user });
};

// ─── Update Profile ───────────────────────────────────────────────────────────
export const updateProfile = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  const { name, avatarUrl, ...profileFields } = req.body;

  const updateObj: any = {};
  if (name) updateObj.name = name;
  if (avatarUrl) updateObj.avatarUrl = avatarUrl;
  Object.keys(profileFields).forEach(k => { updateObj[`profile.${k}`] = profileFields[k]; });

  const user = await User.findByIdAndUpdate(
    req.user!.userId,
    { $set: updateObj },
    { new: true, select: '-passwordHash' }
  );

  res.json({ success: true, data: user });
};
