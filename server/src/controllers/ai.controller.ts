import { Response } from 'express';
import { AuthenticatedRequest } from '../middleware/auth';
import prisma from '../lib/prisma';
import { GoogleGenerativeAI } from '@google/generative-ai';
import { NotFoundError } from '../lib/errors';

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY || '');

// ─── Analyze Trading Journal ──────────────────────────────────────────────────
export const analyzeTrades = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  const userId = req.user!.userId;
  const { period = '30' } = req.query;

  const startDate = new Date();
  startDate.setDate(startDate.getDate() - parseInt(String(period)));

  const trades = await prisma.trade.findMany({
    where: { userId, status: 'CLOSED', entryDate: { gte: startDate } },
    include: { strategy: { select: { name: true } } },
    orderBy: { entryDate: 'asc' },
    take: 100,
  });

  if (trades.length === 0) {
    res.json({
      success: true,
      data: {
        analysis: 'No closed trades found in the selected period. Start journaling your trades to receive AI coaching!',
        insights: [],
        mistakes: [],
        recommendations: [],
      },
    });
    return;
  }

  // Prepare trade summary for AI
  const totalTrades = trades.length;
  const winners = trades.filter(t => Number(t.netPnl) > 0);
  const losers = trades.filter(t => Number(t.netPnl) <= 0);
  const winRate = ((winners.length / totalTrades) * 100).toFixed(1);
  const netPnl = trades.reduce((s, t) => s + Number(t.netPnl || 0), 0).toFixed(2);

  const emotionStats = trades.reduce((acc: Record<string, number>, t) => {
    if (t.emotionBefore) acc[t.emotionBefore] = (acc[t.emotionBefore] || 0) + 1;
    return acc;
  }, {});

  const violations = trades.flatMap(t => t.ruleViolations);
  const violationCounts = violations.reduce((acc: Record<string, number>, v) => {
    acc[v] = (acc[v] || 0) + 1;
    return acc;
  }, {});

  const tradeSummary = trades.slice(0, 20).map(t => ({
    symbol: t.symbol,
    direction: t.direction,
    date: t.entryDate.toISOString().slice(0, 10),
    pnl: Number(t.netPnl || 0).toFixed(2),
    emotionBefore: t.emotionBefore,
    emotionAfter: t.emotionAfter,
    notes: t.notes?.slice(0, 100),
    strategy: t.strategy?.name,
    ruleViolations: t.ruleViolations,
  }));

  const prompt = `You are TradeIQ AI Coach, an expert trading psychologist and performance analyst.

Analyze this trader's journal data and provide actionable insights:

TRADING STATISTICS (Last ${period} days):
- Total Trades: ${totalTrades}
- Win Rate: ${winRate}%
- Net P&L: ₹${netPnl}
- Winners: ${winners.length}, Losers: ${losers.length}
- Emotion Distribution: ${JSON.stringify(emotionStats)}
- Rule Violations: ${JSON.stringify(violationCounts)}

RECENT TRADES (sample):
${JSON.stringify(tradeSummary, null, 2)}

Provide a comprehensive analysis in JSON format with these exact fields:
{
  "overallAssessment": "2-3 sentence overall assessment",
  "performanceScore": 0-100,
  "insights": [
    {"type": "positive|negative|neutral", "title": "", "description": "", "impact": "high|medium|low"}
  ],
  "mistakes": [
    {"type": "", "frequency": "always|often|sometimes", "description": "", "example": "", "fix": ""}
  ],
  "psychologyReport": {
    "dominantEmotion": "",
    "emotionalDisciplineScore": 0-100,
    "tradingBehaviors": [""],
    "psychologicalStrengths": [""],
    "psychologicalWeaknesses": [""]
  },
  "recommendations": [
    {"priority": "high|medium|low", "category": "risk|psychology|strategy|execution", "action": "", "expectedImpact": ""}
  ],
  "weeklyFocus": "One specific thing to focus on this week"
}`;

  try {
    const model = genAI.getGenerativeModel({ model: 'gemini-1.5-flash' });
    const result = await model.generateContent(prompt);
    const text = result.response.text();

    // Extract JSON from response
    const jsonMatch = text.match(/\{[\s\S]*\}/);
    const analysis = jsonMatch ? JSON.parse(jsonMatch[0]) : { overallAssessment: text };

    // Save report
    await prisma.aiReport.create({
      data: {
        userId,
        type: 'CUSTOM',
        title: `AI Analysis - Last ${period} days`,
        content: analysis,
        period: `${period}d`,
      },
    });

    res.json({ success: true, data: analysis });
  } catch (error) {
    // Fallback analysis without AI
    res.json({
      success: true,
      data: {
        overallAssessment: `Based on ${totalTrades} trades with ${winRate}% win rate and ₹${netPnl} net P&L. Configure your Gemini API key for detailed AI analysis.`,
        performanceScore: Math.min(100, Math.round(parseFloat(winRate))),
        insights: [
          { type: winRate > '50' ? 'positive' : 'negative', title: 'Win Rate', description: `Your win rate is ${winRate}%`, impact: 'high' },
        ],
        mistakes: violations.length > 0 ? [{ type: 'Rule Violations', frequency: 'often', description: `You violated trading rules ${violations.length} times`, fix: 'Write down your rules and review before each trade' }] : [],
        recommendations: [{ priority: 'high', category: 'strategy', action: 'Add your Gemini API key to get full AI analysis', expectedImpact: 'Detailed coaching and personalized insights' }],
        weeklyFocus: 'Track your trades consistently and add detailed notes',
      },
    });
  }
};

// ─── Get AI Reports ───────────────────────────────────────────────────────────
export const getAiReports = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  const reports = await prisma.aiReport.findMany({
    where: { userId: req.user!.userId },
    orderBy: { generatedAt: 'desc' },
    take: 10,
  });
  res.json({ success: true, data: reports });
};
