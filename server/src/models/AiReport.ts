import mongoose, { Document, Schema } from 'mongoose';

export interface IAiReport extends Document {
  userId: mongoose.Types.ObjectId;
  type: string;
  title: string;
  content: any;
  period: string;
  generatedAt: Date;
}

const AiReportSchema = new Schema<IAiReport>({
  userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  type: { type: String, enum: ['WEEKLY', 'MONTHLY', 'CUSTOM', 'MISTAKE_ANALYSIS', 'PSYCHOLOGY'], required: true },
  title: { type: String, required: true },
  content: { type: Schema.Types.Mixed, required: true },
  period: { type: String, required: true },
  generatedAt: { type: Date, default: Date.now },
});

AiReportSchema.index({ userId: 1, type: 1 });

export const AiReport = mongoose.model<IAiReport>('AiReport', AiReportSchema);
