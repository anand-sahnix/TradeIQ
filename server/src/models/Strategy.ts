import mongoose, { Document, Schema } from 'mongoose';

export interface IStrategy extends Document {
  _id: mongoose.Types.ObjectId;
  userId: mongoose.Types.ObjectId;
  name: string;
  description?: string;
  setupConditions?: string;
  timeframes: string[];
  markets: string[];
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const StrategySchema = new Schema<IStrategy>({
  userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  name: { type: String, required: true, trim: true },
  description: String,
  setupConditions: String,
  timeframes: { type: [String], default: [] },
  markets: { type: [String], default: [] },
  isActive: { type: Boolean, default: true },
}, { timestamps: true });

StrategySchema.index({ userId: 1 });
StrategySchema.index({ userId: 1, name: 1 }, { unique: true });

export const Strategy = mongoose.model<IStrategy>('Strategy', StrategySchema);
