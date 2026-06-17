import mongoose, { Document, Schema } from 'mongoose';

export interface IGoal extends Document {
  _id: mongoose.Types.ObjectId;
  userId: mongoose.Types.ObjectId;
  type: string;
  title: string;
  description?: string;
  targetValue: number;
  currentValue: number;
  period: string;
  startDate: Date;
  endDate: Date;
  status: 'ACTIVE' | 'COMPLETED' | 'FAILED' | 'PAUSED';
  createdAt: Date;
  updatedAt: Date;
}

const GoalSchema = new Schema<IGoal>({
  userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  type: { type: String, enum: ['PROFIT_TARGET', 'WIN_RATE', 'RISK_LIMIT', 'MAX_DAILY_LOSS', 'MAX_DRAWDOWN', 'TRADE_COUNT', 'CONSISTENCY'], required: true },
  title: { type: String, required: true },
  description: String,
  targetValue: { type: Number, required: true },
  currentValue: { type: Number, default: 0 },
  period: { type: String, enum: ['DAILY', 'WEEKLY', 'MONTHLY', 'QUARTERLY', 'YEARLY'], required: true },
  startDate: { type: Date, required: true },
  endDate: { type: Date, required: true },
  status: { type: String, enum: ['ACTIVE', 'COMPLETED', 'FAILED', 'PAUSED'], default: 'ACTIVE' },
}, { timestamps: true });

GoalSchema.index({ userId: 1 });

export const Goal = mongoose.model<IGoal>('Goal', GoalSchema);
