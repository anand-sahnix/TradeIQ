import { z } from 'zod';

export const registerSchema = z.object({
  body: z.object({
    name: z.string().min(2, 'Name must be at least 2 characters').max(100),
    email: z.string().email('Invalid email address'),
    password: z
      .string()
      .min(8, 'Password must be at least 8 characters')
      .regex(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/, 'Password must contain uppercase, lowercase and number'),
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
      .regex(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/, 'Password must contain uppercase, lowercase and number'),
  }),
});

export const createTradeSchema = z.object({
  body: z.object({
    symbol: z.string().min(1).max(20).toUpperCase(),
    market: z.enum(['STOCKS', 'OPTIONS', 'FUTURES', 'FOREX', 'CRYPTO', 'COMMODITIES', 'INDICES']),
    direction: z.enum(['LONG', 'SHORT']),
    entryDate: z.string().datetime(),
    exitDate: z.string().datetime().optional(),
    entryPrice: z.number().positive(),
    exitPrice: z.number().positive().optional(),
    quantity: z.number().positive(),
    positionSize: z.number().positive().optional(),
    stopLoss: z.number().positive().optional(),
    target: z.number().positive().optional(),
    riskAmount: z.number().optional(),
    charges: z.number().min(0).optional(),
    strategyId: z.string().uuid().optional(),
    setupType: z.string().optional(),
    emotionBefore: z.enum(['CALM', 'CONFIDENT', 'ANXIOUS', 'FEARFUL', 'GREEDY', 'EXCITED', 'FRUSTRATED', 'NEUTRAL', 'FOMO', 'REVENGE']).optional(),
    emotionAfter: z.enum(['CALM', 'CONFIDENT', 'ANXIOUS', 'FEARFUL', 'GREEDY', 'EXCITED', 'FRUSTRATED', 'NEUTRAL', 'FOMO', 'REVENGE']).optional(),
    confidenceLevel: z.number().int().min(1).max(10).optional(),
    notes: z.string().optional(),
    lessonsLearned: z.string().optional(),
    ruleViolations: z.array(z.string()).optional(),
    tags: z.array(z.string()).optional(),
  }),
});

export const tradeFilterSchema = z.object({
  query: z.object({
    page: z.string().optional().transform(v => parseInt(v || '1')),
    limit: z.string().optional().transform(v => Math.min(parseInt(v || '20'), 100)),
    symbol: z.string().optional(),
    market: z.string().optional(),
    direction: z.string().optional(),
    status: z.string().optional(),
    strategyId: z.string().optional(),
    emotionBefore: z.string().optional(),
    startDate: z.string().optional(),
    endDate: z.string().optional(),
    minPnl: z.string().optional().transform(v => v ? parseFloat(v) : undefined),
    maxPnl: z.string().optional().transform(v => v ? parseFloat(v) : undefined),
    sort: z.string().optional().default('entryDate'),
    order: z.enum(['asc', 'desc']).optional().default('desc'),
  }),
});

export const createStrategySchema = z.object({
  body: z.object({
    name: z.string().min(1).max(100),
    description: z.string().optional(),
    setupConditions: z.string().optional(),
    timeframes: z.array(z.string()).optional(),
    markets: z.array(z.string()).optional(),
  }),
});

export const createGoalSchema = z.object({
  body: z.object({
    type: z.enum(['PROFIT_TARGET', 'WIN_RATE', 'RISK_LIMIT', 'MAX_DAILY_LOSS', 'MAX_DRAWDOWN', 'TRADE_COUNT', 'CONSISTENCY']),
    title: z.string().min(1).max(200),
    description: z.string().optional(),
    targetValue: z.number(),
    period: z.enum(['DAILY', 'WEEKLY', 'MONTHLY', 'QUARTERLY', 'YEARLY']),
    startDate: z.string().datetime(),
    endDate: z.string().datetime(),
  }),
});

export function validate(schema: z.ZodSchema) {
  return (req: any, res: any, next: any) => {
    try {
      schema.parse({ body: req.body, query: req.query, params: req.params });
      next();
    } catch (error) {
      next(error);
    }
  };
}
