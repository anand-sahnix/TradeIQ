import { Response } from 'express';
import { AuthenticatedRequest } from '../middleware/auth';
import prisma from '../lib/prisma';

// ─── Dashboard Summary ────────────────────────────────────────────────────────
export const getDashboard = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  const userId = req.user!.userId;
  const { period = '30d' } = req.query;

  const daysMap: Record<string, number> = { '7d': 7, '30d': 30, '90d': 90, '1y': 365, 'all': 9999 };
  const days = daysMap[String(period)] || 30;
  const startDate = new Date();
  startDate.setDate(startDate.getDate() - days);

  const trades = await prisma.trade.findMany({
    where: {
      userId,
      status: 'CLOSED',
      entryDate: days < 9999 ? { gte: startDate } : undefined,
    },
    orderBy: { entryDate: 'asc' },
    select: {
      id: true, entryDate: true, exitDate: true, netPnl: true, pnl: true,
      direction: true, symbol: true, market: true, emotionBefore: true,
      emotionAfter: true, riskAmount: true, pnlPercent: true, rrRatio: true,
    },
  });

  const totalTrades = trades.length;
  const winners = trades.filter(t => Number(t.netPnl) > 0);
  const losers = trades.filter(t => Number(t.netPnl) <= 0);
  const winRate = totalTrades > 0 ? (winners.length / totalTrades) * 100 : 0;
  const netProfit = trades.reduce((sum, t) => sum + Number(t.netPnl || 0), 0);
  const avgWin = winners.length > 0 ? winners.reduce((s, t) => s + Number(t.netPnl), 0) / winners.length : 0;
  const avgLoss = losers.length > 0 ? Math.abs(losers.reduce((s, t) => s + Number(t.netPnl), 0) / losers.length) : 0;
  const profitFactor = avgLoss > 0 ? (avgWin * winners.length) / (avgLoss * losers.length) : 0;
  const expectancy = winRate / 100 * avgWin - (1 - winRate / 100) * avgLoss;
  const largestWin = winners.length > 0 ? Math.max(...winners.map(t => Number(t.netPnl))) : 0;
  const largestLoss = losers.length > 0 ? Math.min(...losers.map(t => Number(t.netPnl))) : 0;

  // Equity curve & drawdown
  let equity = 0;
  let peak = 0;
  let maxDrawdown = 0;
  let currentDrawdown = 0;
  const equityCurve = trades.map(t => {
    equity += Number(t.netPnl || 0);
    if (equity > peak) peak = equity;
    const dd = peak > 0 ? ((peak - equity) / peak) * 100 : 0;
    if (dd > maxDrawdown) maxDrawdown = dd;
    currentDrawdown = dd;
    return { date: t.entryDate, equity: Math.round(equity * 100) / 100, drawdown: -dd };
  });

  // Consecutive wins/losses
  let maxConsecWins = 0, maxConsecLosses = 0, consecWins = 0, consecLosses = 0;
  for (const t of trades) {
    if (Number(t.netPnl) > 0) {
      consecWins++; consecLosses = 0;
      maxConsecWins = Math.max(maxConsecWins, consecWins);
    } else {
      consecLosses++; consecWins = 0;
      maxConsecLosses = Math.max(maxConsecLosses, consecLosses);
    }
  }

  // Monthly returns
  const monthlyMap: Record<string, number> = {};
  for (const t of trades) {
    const key = t.entryDate.toISOString().slice(0, 7);
    monthlyMap[key] = (monthlyMap[key] || 0) + Number(t.netPnl || 0);
  }
  const monthlyReturns = Object.entries(monthlyMap).map(([month, pnl]) => ({ month, pnl: Math.round(pnl * 100) / 100 }));

  // Market distribution
  const marketMap: Record<string, { count: number; pnl: number }> = {};
  for (const t of trades) {
    if (!marketMap[t.market]) marketMap[t.market] = { count: 0, pnl: 0 };
    marketMap[t.market].count++;
    marketMap[t.market].pnl += Number(t.netPnl || 0);
  }
  const marketDistribution = Object.entries(marketMap).map(([market, v]) => ({ market, ...v, pnl: Math.round(v.pnl * 100) / 100 }));

  res.json({
    success: true,
    data: {
      summary: {
        totalTrades,
        winners: winners.length,
        losers: losers.length,
        winRate: Math.round(winRate * 100) / 100,
        netProfit: Math.round(netProfit * 100) / 100,
        avgWin: Math.round(avgWin * 100) / 100,
        avgLoss: Math.round(avgLoss * 100) / 100,
        profitFactor: Math.round(profitFactor * 100) / 100,
        expectancy: Math.round(expectancy * 100) / 100,
        largestWin: Math.round(largestWin * 100) / 100,
        largestLoss: Math.round(largestLoss * 100) / 100,
        maxDrawdown: Math.round(maxDrawdown * 100) / 100,
        currentDrawdown: Math.round(currentDrawdown * 100) / 100,
        maxConsecWins,
        maxConsecLosses,
      },
      equityCurve,
      monthlyReturns,
      marketDistribution,
    },
  });
};

// ─── Performance Analytics ────────────────────────────────────────────────────
export const getPerformance = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  const userId = req.user!.userId;

  const trades = await prisma.trade.findMany({
    where: { userId, status: 'CLOSED' },
    orderBy: { entryDate: 'asc' },
  });

  // Day of week analysis
  const dayNames = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  const dayMap: Record<string, { count: number; pnl: number; wins: number }> = {};
  dayNames.forEach(d => dayMap[d] = { count: 0, pnl: 0, wins: 0 });

  // Hour analysis
  const hourMap: Record<number, { count: number; pnl: number; wins: number }> = {};
  for (let h = 0; h < 24; h++) hourMap[h] = { count: 0, pnl: 0, wins: 0 };

  for (const t of trades) {
    const day = dayNames[t.entryDate.getDay()];
    const hour = t.entryDate.getHours();
    const pnl = Number(t.netPnl || 0);
    const isWin = pnl > 0;
    dayMap[day].count++;
    dayMap[day].pnl += pnl;
    if (isWin) dayMap[day].wins++;
    hourMap[hour].count++;
    hourMap[hour].pnl += pnl;
    if (isWin) hourMap[hour].wins++;
  }

  const dayAnalysis = dayNames.map(day => ({
    day, ...dayMap[day],
    pnl: Math.round(dayMap[day].pnl * 100) / 100,
    winRate: dayMap[day].count > 0 ? Math.round((dayMap[day].wins / dayMap[day].count) * 10000) / 100 : 0,
  }));

  const hourAnalysis = Object.entries(hourMap).map(([hour, v]) => ({
    hour: parseInt(hour),
    label: `${hour.padStart(2, '0')}:00`,
    ...v,
    pnl: Math.round(v.pnl * 100) / 100,
    winRate: v.count > 0 ? Math.round((v.wins / v.count) * 10000) / 100 : 0,
  }));

  // Emotion analysis
  const emotionMap: Record<string, { count: number; pnl: number; wins: number }> = {};
  for (const t of trades) {
    if (t.emotionBefore) {
      if (!emotionMap[t.emotionBefore]) emotionMap[t.emotionBefore] = { count: 0, pnl: 0, wins: 0 };
      emotionMap[t.emotionBefore].count++;
      emotionMap[t.emotionBefore].pnl += Number(t.netPnl || 0);
      if (Number(t.netPnl) > 0) emotionMap[t.emotionBefore].wins++;
    }
  }
  const emotionAnalysis = Object.entries(emotionMap).map(([emotion, v]) => ({
    emotion, ...v,
    pnl: Math.round(v.pnl * 100) / 100,
    winRate: v.count > 0 ? Math.round((v.wins / v.count) * 10000) / 100 : 0,
  }));

  res.json({ success: true, data: { dayAnalysis, hourAnalysis, emotionAnalysis } });
};

// ─── Strategy Performance ─────────────────────────────────────────────────────
export const getStrategyPerformance = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  const userId = req.user!.userId;

  const strategies = await prisma.strategy.findMany({
    where: { userId },
    include: {
      trades: {
        where: { status: 'CLOSED' },
        select: { netPnl: true, pnl: true, riskAmount: true, rrRatio: true },
      },
    },
  });

  const result = strategies.map(s => {
    const trades = s.trades;
    const totalTrades = trades.length;
    const winners = trades.filter(t => Number(t.netPnl) > 0);
    const losers = trades.filter(t => Number(t.netPnl) <= 0);
    const winRate = totalTrades > 0 ? (winners.length / totalTrades) * 100 : 0;
    const netPnl = trades.reduce((sum, t) => sum + Number(t.netPnl || 0), 0);
    const avgWin = winners.length > 0 ? winners.reduce((s, t) => s + Number(t.netPnl), 0) / winners.length : 0;
    const avgLoss = losers.length > 0 ? Math.abs(losers.reduce((s, t) => s + Number(t.netPnl), 0) / losers.length) : 0;
    const profitFactor = avgLoss > 0 ? (avgWin * winners.length) / (avgLoss * losers.length) : 0;
    const avgRR = trades.filter(t => t.rrRatio).length > 0
      ? trades.filter(t => t.rrRatio).reduce((s, t) => s + Number(t.rrRatio), 0) / trades.filter(t => t.rrRatio).length
      : 0;

    return {
      id: s.id, name: s.name, description: s.description, totalTrades,
      winners: winners.length, losers: losers.length,
      winRate: Math.round(winRate * 100) / 100,
      netPnl: Math.round(netPnl * 100) / 100,
      profitFactor: Math.round(profitFactor * 100) / 100,
      avgRR: Math.round(avgRR * 100) / 100,
    };
  });

  res.json({ success: true, data: result });
};
