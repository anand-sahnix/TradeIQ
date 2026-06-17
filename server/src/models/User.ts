import mongoose, { Document, Schema } from 'mongoose';

export interface IUser extends Document {
  _id: mongoose.Types.ObjectId;
  email: string;
  passwordHash?: string;
  googleId?: string;
  name: string;
  avatarUrl?: string;
  role: 'USER' | 'ADMIN' | 'SUPER_ADMIN';
  isVerified: boolean;
  profile: {
    bio?: string;
    tradingStyle?: string;
    preferredMarket?: string;
    timezone: string;
    currency: string;
    startingCapital?: number;
    currentCapital?: number;
    riskPerTrade?: number;
    maxDailyLoss?: number;
    maxDrawdown?: number;
    notifyEmail: boolean;
    notifyWeekly: boolean;
    notifyMonthly: boolean;
  };
  subscription: {
    plan: 'free' | 'pro' | 'premium';
    status: 'ACTIVE' | 'CANCELLED' | 'EXPIRED' | 'TRIAL';
    startDate: Date;
    endDate?: Date;
    tradeLimit: number;
  };
  createdAt: Date;
  updatedAt: Date;
}

const ProfileSchema = new Schema({
  bio: String,
  tradingStyle: String,
  preferredMarket: String,
  timezone: { type: String, default: 'UTC' },
  currency: { type: String, default: 'INR' },
  startingCapital: Number,
  currentCapital: Number,
  riskPerTrade: Number,
  maxDailyLoss: Number,
  maxDrawdown: Number,
  notifyEmail: { type: Boolean, default: true },
  notifyWeekly: { type: Boolean, default: true },
  notifyMonthly: { type: Boolean, default: true },
}, { _id: false });

const SubscriptionSchema = new Schema({
  plan: { type: String, enum: ['free', 'pro', 'premium'], default: 'free' },
  status: { type: String, enum: ['ACTIVE', 'CANCELLED', 'EXPIRED', 'TRIAL'], default: 'ACTIVE' },
  startDate: { type: Date, default: Date.now },
  endDate: Date,
  tradeLimit: { type: Number, default: 50 },
}, { _id: false });

const UserSchema = new Schema<IUser>({
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  passwordHash: String,
  googleId: { type: String, unique: true, sparse: true },
  name: { type: String, required: true, trim: true },
  avatarUrl: String,
  role: { type: String, enum: ['USER', 'ADMIN', 'SUPER_ADMIN'], default: 'USER' },
  isVerified: { type: Boolean, default: false },
  profile: { type: ProfileSchema, default: () => ({}) },
  subscription: { type: SubscriptionSchema, default: () => ({ plan: 'free', status: 'ACTIVE', startDate: new Date(), tradeLimit: 50 }) },
}, { timestamps: true });

UserSchema.index({ email: 1 });

export const User = mongoose.model<IUser>('User', UserSchema);
