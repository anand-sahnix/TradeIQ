import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Seeding database...');

  // Create subscription plans
  const freePlan = await prisma.subscriptionPlan.upsert({
    where: { name: 'free' },
    update: {},
    create: {
      name: 'free',
      displayName: 'Free',
      price: 0,
      billingCycle: 'MONTHLY',
      tradeLimit: 50,
      features: { trades: 50, analytics: 'basic', ai: false, reports: false },
    },
  });

  const proPlan = await prisma.subscriptionPlan.upsert({
    where: { name: 'pro' },
    update: {},
    create: {
      name: 'pro',
      displayName: 'Pro',
      price: 499,
      billingCycle: 'MONTHLY',
      tradeLimit: null,
      features: { trades: 'unlimited', analytics: 'advanced', ai: true, reports: true },
    },
  });

  const premiumPlan = await prisma.subscriptionPlan.upsert({
    where: { name: 'premium' },
    update: {},
    create: {
      name: 'premium',
      displayName: 'Premium',
      price: 999,
      billingCycle: 'MONTHLY',
      tradeLimit: null,
      features: { trades: 'unlimited', analytics: 'advanced', ai: true, reports: true, api: true, support: 'priority' },
    },
  });

  console.log('✅ Plans created:', freePlan.name, proPlan.name, premiumPlan.name);

  // Create demo user
  const passwordHash = await bcrypt.hash('Demo@1234', 12);
  const demoUser = await prisma.user.upsert({
    where: { email: 'demo@tradeiq.app' },
    update: {},
    create: {
      name: 'Demo Trader',
      email: 'demo@tradeiq.app',
      passwordHash,
      isVerified: true,
      profile: {
        create: {
          tradingStyle: 'Intraday',
          preferredMarket: 'STOCKS',
          timezone: 'Asia/Kolkata',
          currency: 'INR',
          startingCapital: 500000,
          riskPerTrade: 1,
          maxDailyLoss: 5000,
        },
      },
      subscription: {
        create: {
          planId: proPlan.id,
          status: 'ACTIVE',
          startDate: new Date(),
          endDate: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000),
        },
      },
    },
  });

  console.log('✅ Demo user created:', demoUser.email);

  // Create strategies for demo user
  const strategy1 = await prisma.strategy.upsert({
    where: { userId_name: { userId: demoUser.id, name: 'Breakout Momentum' } },
    update: {},
    create: {
      userId: demoUser.id,
      name: 'Breakout Momentum',
      description: 'Buy breakouts above key resistance with volume confirmation',
      setupConditions: 'Price breaks above 52W high or key resistance. Volume > 2x average.',
      timeframes: ['15m', '1h', '1D'],
      markets: ['STOCKS', 'FUTURES'],
    },
  });

  const strategy2 = await prisma.strategy.upsert({
    where: { userId_name: { userId: demoUser.id, name: 'Reversal Setup' } },
    update: {},
    create: {
      userId: demoUser.id,
      name: 'Reversal Setup',
      description: 'Counter-trend trades at key support/resistance levels',
      setupConditions: 'Price at major S/R zone + divergence on RSI',
      timeframes: ['5m', '15m'],
      markets: ['STOCKS', 'OPTIONS'],
    },
  });

  console.log('✅ Strategies created');

  // Create sample trades
  const symbols = ['RELIANCE', 'TCS', 'INFY', 'HDFCBANK', 'NIFTY24JAN', 'BANKNIFTY', 'ADANIENT', 'TATAMOTORS'];
  const markets: any[] = ['STOCKS', 'OPTIONS', 'FUTURES'];
  const emotions: any[] = ['CALM', 'CONFIDENT', 'NEUTRAL', 'ANXIOUS', 'EXCITED', 'FEARFUL'];

  for (let i = 0; i < 30; i++) {
    const isLong = Math.random() > 0.4;
    const symbol = symbols[Math.floor(Math.random() * symbols.length)];
    const market = markets[Math.floor(Math.random() * markets.length)];
    const entryPrice = 100 + Math.random() * 4000;
    const quantity = Math.floor(Math.random() * 100) + 10;
    const pnlMultiplier = isLong ? 1 : -1;
    const priceMove = (Math.random() - 0.4) * entryPrice * 0.05 * pnlMultiplier;
    const exitPrice = entryPrice + priceMove;
    const pnl = priceMove * quantity;
    const charges = 50 + Math.random() * 200;
    const daysAgo = Math.floor(Math.random() * 90);
    const entryDate = new Date(Date.now() - daysAgo * 24 * 60 * 60 * 1000);
    const exitDate = new Date(entryDate.getTime() + Math.random() * 8 * 60 * 60 * 1000);

    await prisma.trade.create({
      data: {
        userId: demoUser.id,
        symbol,
        market,
        direction: isLong ? 'LONG' : 'SHORT',
        status: 'CLOSED',
        entryDate,
        exitDate,
        entryPrice,
        exitPrice,
        quantity,
        positionSize: entryPrice * quantity,
        stopLoss: isLong ? entryPrice * 0.98 : entryPrice * 1.02,
        target: isLong ? entryPrice * 1.04 : entryPrice * 0.96,
        riskAmount: entryPrice * quantity * 0.01,
        pnl,
        netPnl: pnl - charges,
        pnlPercent: (priceMove / entryPrice) * 100,
        rrRatio: Math.abs(priceMove) / (entryPrice * 0.02),
        charges,
        strategyId: Math.random() > 0.5 ? strategy1.id : strategy2.id,
        emotionBefore: emotions[Math.floor(Math.random() * emotions.length)],
        emotionAfter: emotions[Math.floor(Math.random() * emotions.length)],
        confidenceLevel: Math.floor(Math.random() * 10) + 1,
        notes: `Trade on ${symbol}. Market conditions were ${Math.random() > 0.5 ? 'favorable' : 'choppy'}.`,
        tags: ['intraday', symbol.toLowerCase()],
      },
    });
  }

  console.log('✅ 30 sample trades created');

  // Create a goal
  await prisma.goal.create({
    data: {
      userId: demoUser.id,
      type: 'PROFIT_TARGET',
      title: 'Monthly Profit Goal - June 2026',
      targetValue: 50000,
      currentValue: 32000,
      period: 'MONTHLY',
      startDate: new Date('2026-06-01'),
      endDate: new Date('2026-06-30'),
    },
  });

  console.log('✅ Sample goal created');
  console.log('\n🎉 Seed complete!');
  console.log('Demo user: demo@tradeiq.app / Demo@1234');
}

main()
  .catch(e => { console.error(e); process.exit(1); })
  .finally(async () => { await prisma.$disconnect(); });
