import { z } from 'zod';

// ─── Helper: accept datetime-local (no Z) AND full ISO strings ───────────────
// HTML datetime-local sends "2024-01-15T10:30" (no timezone).
// Zod v4 .datetime() requires UTC Z suffix. We coerce to ISO string instead.
const flexibleDate = z
  .string()
  .min(1, 'Date is required')
  .transform((val) => {
    const d = new Date(val);
    if (isNaN(d.getTime())) throw new Error('Invalid date');
    return d.toISOString();
  });

const optionalFlexibleDate = z
  .string()
  .optional()
  .nullable()
  .transform((val) => {
    if (!val || val.trim() === '') return undefined;
    const d = new Date(val);
    if (isNaN(d.getTime())) return undefined;
    return d.toISOString();
  });

// ─── Helper: optional enum that treats empty string as undefined ──────────────
function optionalEnum<T extends [string, ...string[]]>(values: T) {
  return z
    .string()
    .optional()
    .nullable()
    .transform((v) => (v && v.trim() !== '' ? v : undefined))
    .pipe(z.enum(values).optional());
}

const EMOTIONS = [
  'CALM', 'CONFIDENT', 'ANXIOUS', 'FEARFUL', 'GREEDY',
  'EXCITED', 'FRUSTRATED', 'NEUTRAL', 'FOMO', 'REVENGE',
] as [string, ...string[]];

// ─── Auth Schemas ─────────────────────────────────────────────────────────────
export const registerSchema = z.object({
  body: z.object({
    name: z.string().min(2, 'Name must be at least 2 characters').max(100),
    email: z.string().email('Invalid email address'),
    password: z
      .string()
      .min(8, 'Password must be at least 8 characters')
      .regex(
        /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/,
        'Password must contain uppercase, lowercase and number'
      ),
  }),
});

export const loginSchema = z.object({
  body: z.object({
    email: z.string().email('Invalid email address'),
    password: z.string().min(1, 'Password is required'),
  }),
});

export const forgotPasswordSchema = z.object({
  body: z.object({
    email: z.string().email('Invalid email address'),
  }),
});

export const resetPasswordSchema = z.object({
  body: z.object({
    token: z.string().min(1, 'Token is required'),
    password: z
      .string()
      .min(8, 'Password must be at least 8 characters')
      .regex(
        /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/,
        'Password must contain uppercase, lowercase and number'
      ),
  }),
});

// ─── Trade Schemas ────────────────────────────────────────────────────────────
export const createTradeSchema = z.object({
  body: z.object({
    symbol:           z.string().min(1, 'Symbol is required').max(20),
    market:           z.enum(['STOCKS', 'OPTIONS', 'FUTURES', 'FOREX', 'CRYPTO', 'COMMODITIES', 'INDICES']),
    direction:        z.enum(['LONG', 'SHORT']),
    entryDate:        flexibleDate,
    exitDate:         optionalFlexibleDate,
    entryPrice:       z.number().positive('Entry price must be positive'),
    exitPrice:        z.number().positive().optional().nullable(),
    quantity:         z.number().positive('Quantity must be positive'),
    positionSize:     z.number().min(0).optional().nullable(),
    stopLoss:         z.number().min(0).optional().nullable(),
    target:           z.number().min(0).optional().nullable(),
    riskAmount:       z.number().min(0).optional().nullable(),
    charges:          z.number().min(0).optional().default(0),
    strategyId:       z.string().uuid().optional().nullable(),
    setupType:        z.string().optional().nullable(),
    emotionBefore:    optionalEnum(EMOTIONS),
    emotionAfter:     optionalEnum(EMOTIONS),
    confidenceLevel:  z.number().int().min(1).max(10).optional().nullable(),
    notes:            z.string().optional().nullable(),
    lessonsLearned:   z.string().optional().nullable(),
    ruleViolations:   z.array(z.string()).optional().default([]),
    tags:             z.array(z.string()).optional().default([]),
  }),
});

// Use the same schema for updates but all fields optional
export const updateTradeSchema = createTradeSchema;

export const tradeFilterSchema = z.object({
  query: z.object({
    page:          z.string().optional().transform(v => parseInt(v || '1')),
    limit:         z.string().optional().transform(v => Math.min(parseInt(v || '20'), 100)),
    symbol:        z.string().optional(),
    market:        z.string().optional(),
    direction:     z.string().optional(),
    status:        z.string().optional(),
    strategyId:    z.string().optional(),
    emotionBefore: z.string().optional(),
    startDate:     z.string().optional(),
    endDate:       z.string().optional(),
    minPnl:        z.string().optional().transform(v => v ? parseFloat(v) : undefined),
    maxPnl:        z.string().optional().transform(v => v ? parseFloat(v) : undefined),
    sort:          z.string().optional().default('entryDate'),
    order:         z.enum(['asc', 'desc']).optional().default('desc'),
  }),
});

// ─── Strategy / Goal Schemas ──────────────────────────────────────────────────
export const createStrategySchema = z.object({
  body: z.object({
    name:            z.string().min(1).max(100),
    description:     z.string().optional(),
    setupConditions: z.string().optional(),
    timeframes:      z.array(z.string()).optional(),
    markets:         z.array(z.string()).optional(),
  }),
});

export const createGoalSchema = z.object({
  body: z.object({
    type:        z.enum(['PROFIT_TARGET', 'WIN_RATE', 'RISK_LIMIT', 'MAX_DAILY_LOSS', 'MAX_DRAWDOWN', 'TRADE_COUNT', 'CONSISTENCY']),
    title:       z.string().min(1).max(200),
    description: z.string().optional(),
    targetValue: z.number(),
    period:      z.enum(['DAILY', 'WEEKLY', 'MONTHLY', 'QUARTERLY', 'YEARLY']),
    startDate:   flexibleDate,
    endDate:     flexibleDate,
  }),
});

// ─── Validate middleware ───────────────────────────────────────────────────────
export function validate(schema: z.ZodSchema) {
  return (req: any, _res: any, next: any) => {
    try {
      const result = schema.parse({ body: req.body, query: req.query, params: req.params }) as any;
      // Merge transformed values back into req so controllers see coerced data
      if (result?.body)   req.body   = result.body;
      if (result?.query)  req.query  = result.query;
      if (result?.params) req.params = result.params;
      next();
    } catch (error) {
      next(error);
    }
  };
}
