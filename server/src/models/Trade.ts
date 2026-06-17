import mongoose, { Document, Schema } from 'mongoose';

export interface ITrade extends Document {
  _id: mongoose.Types.ObjectId;
  userId: mongoose.Types.ObjectId;
  symbol: string;
  market: 'STOCKS' | 'OPTIONS' | 'FUTURES' | 'FOREX' | 'CRYPTO' | 'COMMODITIES' | 'INDICES';
  direction: 'LONG' | 'SHORT';
  status: 'OPEN' | 'CLOSED' | 'PARTIAL' | 'CANCELLED';
  entryDate: Date;
  exitDate?: Date;
  entryPrice: number;
  exitPrice?: number;
  quantity: number;
  positionSize?: number;
  stopLoss?: number;
  target?: number;
  riskAmount?: number;
  pnl?: number;
  pnlPercent?: number;
  rrRatio?: number;
  charges: number;
  netPnl?: number;
  strategyId?: mongoose.Types.ObjectId;
  setupType?: string;
  emotionBefore?: string;
  emotionAfter?: string;
  confidenceLevel?: number;
  notes?: string;
  lessonsLearned?: string;
  ruleViolations: string[];
  tags: string[];
  screenshots: Array<{ url: string; publicId: string; label?: string; createdAt: Date }>;
  createdAt: Date;
  updatedAt: Date;
}

const ScreenshotSchema = new Schema({
  url: { type: String, required: true },
  publicId: { type: String, required: true },
  label: String,
  createdAt: { type: Date, default: Date.now },
}, { _id: true });

const MARKETS = ['STOCKS', 'OPTIONS', 'FUTURES', 'FOREX', 'CRYPTO', 'COMMODITIES', 'INDICES'];
const EMOTIONS = ['CALM', 'CONFIDENT', 'ANXIOUS', 'FEARFUL', 'GREEDY', 'EXCITED', 'FRUSTRATED', 'NEUTRAL', 'FOMO', 'REVENGE'];

const TradeSchema = new Schema<ITrade>({
  userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  symbol: { type: String, required: true, uppercase: true, trim: true },
  market: { type: String, enum: MARKETS, required: true },
  direction: { type: String, enum: ['LONG', 'SHORT'], required: true },
  status: { type: String, enum: ['OPEN', 'CLOSED', 'PARTIAL', 'CANCELLED'], default: 'OPEN' },
  entryDate: { type: Date, required: true },
  exitDate: Date,
  entryPrice: { type: Number, required: true },
  exitPrice: Number,
  quantity: { type: Number, required: true },
  positionSize: Number,
  stopLoss: Number,
  target: Number,
  riskAmount: Number,
  pnl: Number,
  pnlPercent: Number,
  rrRatio: Number,
  charges: { type: Number, default: 0 },
  netPnl: Number,
  strategyId: { type: Schema.Types.ObjectId, ref: 'Strategy' },
  setupType: String,
  emotionBefore: { type: String, enum: [...EMOTIONS, null] },
  emotionAfter: { type: String, enum: [...EMOTIONS, null] },
  confidenceLevel: { type: Number, min: 1, max: 10 },
  notes: String,
  lessonsLearned: String,
  ruleViolations: { type: [String], default: [] },
  tags: { type: [String], default: [] },
  screenshots: { type: [ScreenshotSchema], default: [] },
}, { timestamps: true });

TradeSchema.index({ userId: 1, entryDate: -1 });
TradeSchema.index({ userId: 1, status: 1 });
TradeSchema.index({ userId: 1, market: 1 });
TradeSchema.index({ userId: 1, symbol: 1 });
TradeSchema.index({ userId: 1, strategyId: 1 });

export const Trade = mongoose.model<ITrade>('Trade', TradeSchema);
