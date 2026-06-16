import { Response } from 'express';
import { AuthenticatedRequest } from '../middleware/auth';
import prisma from '../lib/prisma';
import { NotFoundError } from '../lib/errors';
import { Prisma, Market, Direction, TradeStatus, Emotion } from '@prisma/client';

// ─── Helpers ─────────────────────────────────────────────────────────────────
function calculatePnL(
  direction: Direction,
  entryPrice: number,
  exitPrice: number,
  quantity: number,
  charges: number = 0
): { pnl: number; netPnl: number; pnlPercent: number } {
  const pnl =
    direction === 'LONG'
      ? (exitPrice - entryPrice) * quantity
      : (entryPrice - exitPrice) * quantity;
  const netPnl = pnl - charges;
  const pnlPercent = (pnl / (entryPrice * quantity)) * 100;
  return { pnl, netPnl, pnlPercent };
}

function calculateRR(
  direction: Direction,
  entryPrice: number,
  target: number | undefined,
  stopLoss: number | undefined
): number | null {
  if (!target || !stopLoss) return null;
  const reward =
    direction === 'LONG' ? target - entryPrice : entryPrice - target;
  const risk =
    direction === 'LONG' ? entryPrice - stopLoss : stopLoss - entryPrice;
  if (risk <= 0) return null;
  return reward / risk;
}

function str(v: unknown): string {
  return Array.isArray(v) ? String(v[0]) : String(v);
}

// ─── Get All Trades ──────────────────────────────────────────────────────────
export const getTrades = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  const q = req.query;
  const page = parseInt(str(q.page || '1'));
  const limit = Math.min(parseInt(str(q.limit || '20')), 100);
  const symbol = q.symbol ? str(q.symbol) : undefined;
  const market = q.market ? str(q.market) as Market : undefined;
  const direction = q.direction ? str(q.direction) as Direction : undefined;
  const status = q.status ? str(q.status) as TradeStatus : undefined;
  const strategyId = q.strategyId ? str(q.strategyId) : undefined;
  const emotionBefore = q.emotionBefore ? str(q.emotionBefore) as Emotion : undefined;
  const startDate = q.startDate ? str(q.startDate) : undefined;
  const endDate = q.endDate ? str(q.endDate) : undefined;
  const minPnl = q.minPnl ? parseFloat(str(q.minPnl)) : undefined;
  const maxPnl = q.maxPnl ? parseFloat(str(q.maxPnl)) : undefined;
  const sort = q.sort ? str(q.sort) : 'entryDate';
  const order = (q.order === 'asc' ? 'asc' : 'desc') as 'asc' | 'desc';

  const where: Prisma.TradeWhereInput = {
    userId: req.user!.userId,
    ...(symbol && { symbol: { contains: symbol, mode: 'insensitive' } }),
    ...(market && { market }),
    ...(direction && { direction }),
    ...(status && { status }),
    ...(strategyId && { strategyId }),
    ...(emotionBefore && { emotionBefore }),
    ...(startDate || endDate
      ? {
          entryDate: {
            ...(startDate && { gte: new Date(startDate) }),
            ...(endDate && { lte: new Date(endDate) }),
          },
        }
      : {}),
    ...(minPnl !== undefined || maxPnl !== undefined
      ? {
          netPnl: {
            ...(minPnl !== undefined && { gte: minPnl }),
            ...(maxPnl !== undefined && { lte: maxPnl }),
          },
        }
      : {}),
  };

  const [trades, total] = await Promise.all([
    prisma.trade.findMany({
      where,
      skip: (page - 1) * limit,
      take: limit,
      orderBy: { [sort]: order },
      include: {
        strategy: { select: { id: true, name: true } },
        screenshots: true,
      },
    }),
    prisma.trade.count({ where }),
  ]);

  res.json({
    success: true,
    data: trades,
    pagination: { page, limit, total, pages: Math.ceil(total / limit) },
  });
};

// ─── Get Single Trade ────────────────────────────────────────────────────────
export const getTrade = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  const id = str(req.params.id);
  const trade = await prisma.trade.findFirst({
    where: { id, userId: req.user!.userId },
    include: { strategy: true, screenshots: true },
  });

  if (!trade) throw new NotFoundError('Trade');
  res.json({ success: true, data: trade });
};

// ─── Create Trade ────────────────────────────────────────────────────────────
export const createTrade = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  const {
    symbol, market, direction, entryDate, exitDate, entryPrice, exitPrice,
    quantity, positionSize, stopLoss, target, riskAmount, charges = 0,
    strategyId, setupType, emotionBefore, emotionAfter, confidenceLevel,
    notes, lessonsLearned, ruleViolations = [], tags = [],
  } = req.body;

  let pnlData: Partial<{ pnl: number; netPnl: number; pnlPercent: number }> = {};
  let rrRatio: number | null = null;
  let tradeStatus: TradeStatus = 'OPEN';

  if (exitPrice && exitDate) {
    pnlData = calculatePnL(direction as Direction, entryPrice, exitPrice, quantity, charges);
    tradeStatus = 'CLOSED';
  }

  rrRatio = calculateRR(direction as Direction, entryPrice, target, stopLoss);

  const trade = await prisma.trade.create({
    data: {
      userId: req.user!.userId,
      symbol: String(symbol).toUpperCase(),
      market: market as Market,
      direction: direction as Direction,
      status: tradeStatus,
      entryDate: new Date(entryDate),
      exitDate: exitDate ? new Date(exitDate) : null,
      entryPrice,
      exitPrice: exitPrice || null,
      quantity,
      positionSize: positionSize || null,
      stopLoss: stopLoss || null,
      target: target || null,
      riskAmount: riskAmount || null,
      charges,
      rrRatio: rrRatio || null,
      ...pnlData,
      strategyId: strategyId || null,
      setupType: setupType || null,
      emotionBefore: (emotionBefore as Emotion) || null,
      emotionAfter: (emotionAfter as Emotion) || null,
      confidenceLevel: confidenceLevel || null,
      notes: notes || null,
      lessonsLearned: lessonsLearned || null,
      ruleViolations,
      tags,
    },
    include: { strategy: true, screenshots: true },
  });

  res.status(201).json({ success: true, data: trade });
};

// ─── Update Trade ────────────────────────────────────────────────────────────
export const updateTrade = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  const id = str(req.params.id);
  const existing = await prisma.trade.findFirst({
    where: { id, userId: req.user!.userId },
  });
  if (!existing) throw new NotFoundError('Trade');

  const updateData: Record<string, any> = { ...req.body };
  const charges = updateData.charges ?? Number(existing.charges) ?? 0;

  if (updateData.exitPrice && (updateData.exitDate || existing.exitDate)) {
    const dir = (updateData.direction || existing.direction) as Direction;
    const entryP = updateData.entryPrice || Number(existing.entryPrice);
    const { pnl, netPnl, pnlPercent } = calculatePnL(dir, entryP, updateData.exitPrice, updateData.quantity || Number(existing.quantity), charges);
    Object.assign(updateData, { pnl, netPnl, pnlPercent, status: 'CLOSED' });
  }

  if (updateData.target || updateData.stopLoss) {
    const dir = (updateData.direction || existing.direction) as Direction;
    const entryP = updateData.entryPrice || Number(existing.entryPrice);
    updateData.rrRatio = calculateRR(dir, entryP, updateData.target || Number(existing.target), updateData.stopLoss || Number(existing.stopLoss));
  }

  if (updateData.entryDate) updateData.entryDate = new Date(updateData.entryDate);
  if (updateData.exitDate) updateData.exitDate = new Date(updateData.exitDate);

  const trade = await prisma.trade.update({
    where: { id },
    data: updateData,
    include: { strategy: true, screenshots: true },
  });

  res.json({ success: true, data: trade });
};

// ─── Delete Trade ────────────────────────────────────────────────────────────
export const deleteTrade = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  const id = str(req.params.id);
  const trade = await prisma.trade.findFirst({
    where: { id, userId: req.user!.userId },
  });
  if (!trade) throw new NotFoundError('Trade');

  await prisma.trade.delete({ where: { id } });
  res.json({ success: true, message: 'Trade deleted successfully' });
};

// ─── Bulk Delete ─────────────────────────────────────────────────────────────
export const bulkDeleteTrades = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  const { ids } = req.body as { ids: string[] };
  await prisma.trade.deleteMany({
    where: { id: { in: ids }, userId: req.user!.userId },
  });
  res.json({ success: true, message: `${ids.length} trades deleted` });
};
