import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { analyticsApi } from '@/lib/api';
import { formatCurrency, formatPercent, formatDate, getPnLClass, getMarketColor } from '@/lib/utils';
import {
  AreaChart, Area, BarChart, Bar, PieChart, Pie, Cell,
  ResponsiveContainer, XAxis, YAxis, Tooltip, Legend,
} from 'recharts';
import {
  TrendingUp, TrendingDown, Target, AlertTriangle,
  BarChart3, Activity, Zap, Award, Plus, RefreshCw,
} from 'lucide-react';

// ─── Types ─────────────────────────────────────────────────────────────────────

interface KPISummary {
  totalTrades: number;
  netProfit: number;
  winRate: number;
  profitFactor: number;
  avgWinner: number;
  avgLoser: number;
  maxDrawdown: number;
  expectancy: number;
}

interface EquityPoint {
  date: string;
  equity: number;
  pnl: number;
}

interface MonthlyReturn {
  month: string;
  return: number;
  trades: number;
}

interface MarketDist {
  market: string;
  count: number;
  pnl: number;
}

interface RecentTrade {
  id: string;
  symbol: string;
  direction: 'LONG' | 'SHORT';
  market: string;
  entryDate: string;
  exitDate?: string;
  pnl?: number;
  status: 'OPEN' | 'CLOSED' | 'CANCELLED';
  riskReward?: number;
}

interface DashboardData {
  summary: KPISummary;
  equityCurve: EquityPoint[];
  monthlyReturns: MonthlyReturn[];
  marketDistribution: MarketDist[];
  recentTrades: RecentTrade[];
  totalTradesCount: number;
}

// ─── Period Options ─────────────────────────────────────────────────────────────
const PERIODS = [
  { label: '7D', value: '7d' },
  { label: '30D', value: '30d' },
  { label: '90D', value: '90d' },
  { label: '1Y', value: '1y' },
  { label: 'ALL', value: 'all' },
] as const;

type Period = typeof PERIODS[number]['value'];

// ─── Skeleton Component ─────────────────────────────────────────────────────────
function Skeleton({ width = '100%', height = 20, style = {} }: { width?: string | number; height?: number; style?: React.CSSProperties }) {
  return (
    <div
      className="skeleton"
      style={{ width, height, borderRadius: 'var(--radius-md)', ...style }}
    />
  );
}

// ─── KPI Card Component ─────────────────────────────────────────────────────────
interface KPICardProps {
  title: string;
  value: string;
  subvalue?: string;
  icon: React.ReactNode;
  trend?: 'up' | 'down' | 'neutral';
  trendValue?: string;
  iconBg?: string;
  loading?: boolean;
}

function KPICard({ title, value, subvalue, icon, trend, trendValue, iconBg, loading }: KPICardProps) {
  if (loading) {
    return (
      <div className="kpi-card" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <Skeleton height={14} width="60%" />
        <Skeleton height={32} width="80%" />
        <Skeleton height={12} width="40%" />
      </div>
    );
  }

  const trendColor = trend === 'up' ? 'var(--profit)' : trend === 'down' ? 'var(--loss)' : 'var(--text-muted)';

  return (
    <div className="kpi-card animate-fade-in">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 16 }}>
        <span style={{ fontSize: 12, fontWeight: 500, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
          {title}
        </span>
        <div style={{
          width: 36, height: 36, borderRadius: 'var(--radius-md)',
          background: iconBg || 'var(--accent-dim)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          color: 'var(--accent)',
          flexShrink: 0,
        }}>
          {icon}
        </div>
      </div>
      <div style={{ fontFamily: 'var(--font-mono)', fontSize: 26, fontWeight: 600, color: 'var(--text-primary)', lineHeight: 1, marginBottom: 8 }}>
        {value}
      </div>
      {(trendValue || subvalue) && (
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          {trend && (
            <span style={{ color: trendColor, fontSize: 11, fontWeight: 600 }}>
              {trend === 'up' ? '▲' : trend === 'down' ? '▼' : '—'}
            </span>
          )}
          <span style={{ fontSize: 12, color: trendValue ? trendColor : 'var(--text-muted)', fontFamily: 'var(--font-mono)' }}>
            {trendValue || subvalue}
          </span>
        </div>
      )}
    </div>
  );
}

// ─── Custom Tooltip ─────────────────────────────────────────────────────────────
const CustomTooltip = ({ active, payload, label, currencyFormat = true }: any) => {
  if (!active || !payload?.length) return null;
  return (
    <div style={{
      background: 'var(--bg-elevated)', border: '1px solid var(--border-strong)',
      borderRadius: 'var(--radius-md)', padding: '10px 14px',
      boxShadow: 'var(--shadow-md)', fontFamily: 'var(--font-sans)', minWidth: 140,
    }}>
      <p style={{ fontSize: 11, color: 'var(--text-muted)', marginBottom: 6 }}>{label}</p>
      {payload.map((entry: any, i: number) => (
        <div key={i} style={{ display: 'flex', justifyContent: 'space-between', gap: 16, fontSize: 13, fontFamily: 'var(--font-mono)' }}>
          <span style={{ color: 'var(--text-secondary)' }}>{entry.name}</span>
          <span style={{ color: entry.value >= 0 ? 'var(--profit)' : 'var(--loss)', fontWeight: 600 }}>
            {currencyFormat ? formatCurrency(entry.value) : entry.value}
          </span>
        </div>
      ))}
    </div>
  );
};

// ─── Custom Pie Label ────────────────────────────────────────────────────────────
const renderCustomPieLabel = ({ cx, cy, midAngle, innerRadius, outerRadius, percent, name }: any) => {
  if (percent < 0.05) return null;
  const RADIAN = Math.PI / 180;
  const radius = innerRadius + (outerRadius - innerRadius) * 0.5;
  const x = cx + radius * Math.cos(-midAngle * RADIAN);
  const y = cy + radius * Math.sin(-midAngle * RADIAN);
  return (
    <text x={x} y={y} fill="#fff" textAnchor="middle" dominantBaseline="central" fontSize={11} fontWeight={600}>
      {`${(percent * 100).toFixed(0)}%`}
    </text>
  );
};

// ─── Empty State ────────────────────────────────────────────────────────────────
function EmptyState({ onAddTrade }: { onAddTrade?: () => void }) {
  return (
    <div style={{
      display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
      padding: '80px 24px', gap: 20, textAlign: 'center',
    }}>
      <div style={{
        width: 80, height: 80, borderRadius: '50%', background: 'var(--accent-dim)',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        border: '2px solid rgba(0,212,170,0.2)',
        boxShadow: 'var(--shadow-accent)',
      }}>
        <BarChart3 size={36} color="var(--accent)" />
      </div>
      <div>
        <h2 style={{ fontSize: 22, fontWeight: 700, color: 'var(--text-primary)', marginBottom: 8 }}>
          Your journey starts here
        </h2>
        <p style={{ fontSize: 14, color: 'var(--text-secondary)', maxWidth: 380, lineHeight: 1.7 }}>
          You haven't logged any trades yet. Add your first trade to unlock analytics, equity curves, and AI-powered insights.
        </p>
      </div>
      <div style={{ display: 'flex', gap: 12, marginTop: 8 }}>
        <button className="btn btn-primary" onClick={onAddTrade}>
          <Plus size={16} />
          Log Your First Trade
        </button>
        <button className="btn btn-secondary">
          Import Trades
        </button>
      </div>
      <div style={{
        display: 'flex', gap: 32, marginTop: 24,
        padding: '20px 32px',
        background: 'var(--bg-card)',
        border: '1px solid var(--border)',
        borderRadius: 'var(--radius-lg)',
      }}>
        {[
          { label: 'Analytics', desc: 'Deep performance insights' },
          { label: 'AI Coach', desc: 'Personalized feedback' },
          { label: 'Risk Mgmt', desc: 'Protect your capital' },
        ].map(f => (
          <div key={f.label} style={{ textAlign: 'center' }}>
            <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--accent)', marginBottom: 4 }}>{f.label}</div>
            <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>{f.desc}</div>
          </div>
        ))}
      </div>
    </div>
  );
}

// ─── Chart Skeletons ────────────────────────────────────────────────────────────
function ChartSkeleton({ height = 240 }: { height?: number }) {
  return (
    <div style={{ height, display: 'flex', alignItems: 'flex-end', gap: 6, padding: '0 8px' }}>
      {Array.from({ length: 12 }).map((_, i) => (
        <div
          key={i}
          className="skeleton"
          style={{
            flex: 1,
            height: `${30 + Math.random() * 60}%`,
            borderRadius: 'var(--radius-sm) var(--radius-sm) 0 0',
          }}
        />
      ))}
    </div>
  );
}

// ─── Main Dashboard Component ───────────────────────────────────────────────────
export default function Dashboard() {
  const [period, setPeriod] = useState<Period>('30d');

  const { data: response, isLoading, isError, refetch, isFetching } = useQuery({
    queryKey: ['dashboard', period],
    queryFn: () => analyticsApi.getDashboard(period),
    staleTime: 60_000,
    retry: 2,
  });

  const data: DashboardData | null = response?.data?.data ?? null;
  const isEmpty = !isLoading && (!data || data.totalTradesCount === 0);
  const summary = data?.summary;

  const kpiCards = [
    {
      title: 'Total Trades',
      value: summary ? String(summary.totalTrades) : '—',
      icon: <Activity size={18} />,
      subvalue: 'All time journaled',
      iconBg: 'var(--accent-dim)',
    },
    {
      title: 'Net Profit',
      value: summary ? formatCurrency(summary.netProfit) : '—',
      icon: summary?.netProfit >= 0 ? <TrendingUp size={18} /> : <TrendingDown size={18} />,
      trend: (summary?.netProfit ?? 0) >= 0 ? 'up' as const : 'down' as const,
      trendValue: summary ? formatPercent((summary.netProfit / 100000) * 100) : undefined,
      iconBg: (summary?.netProfit ?? 0) >= 0 ? 'var(--profit-dim)' : 'var(--loss-dim)',
    },
    {
      title: 'Win Rate',
      value: summary ? `${summary.winRate.toFixed(1)}%` : '—',
      icon: <Target size={18} />,
      trend: (summary?.winRate ?? 0) >= 50 ? 'up' as const : 'down' as const,
      trendValue: summary ? (summary.winRate >= 50 ? 'Above target' : 'Below 50%') : undefined,
      iconBg: (summary?.winRate ?? 0) >= 50 ? 'var(--profit-dim)' : 'var(--loss-dim)',
    },
    {
      title: 'Profit Factor',
      value: summary ? summary.profitFactor.toFixed(2) : '—',
      icon: <Zap size={18} />,
      trend: (summary?.profitFactor ?? 0) >= 1.5 ? 'up' as const : (summary?.profitFactor ?? 0) >= 1 ? 'neutral' as const : 'down' as const,
      trendValue: summary ? (summary.profitFactor >= 1.5 ? 'Excellent' : summary.profitFactor >= 1 ? 'Profitable' : 'Needs work') : undefined,
      iconBg: 'rgba(68,138,255,0.12)',
    },
    {
      title: 'Avg Winner',
      value: summary ? formatCurrency(summary.avgWinner) : '—',
      icon: <Award size={18} />,
      iconBg: 'var(--profit-dim)',
    },
    {
      title: 'Avg Loser',
      value: summary ? formatCurrency(Math.abs(summary.avgLoser)) : '—',
      icon: <TrendingDown size={18} />,
      subvalue: summary ? `R:R ${summary.avgWinner && summary.avgLoser ? (summary.avgWinner / Math.abs(summary.avgLoser)).toFixed(2) : '—'}` : undefined,
      iconBg: 'var(--loss-dim)',
    },
    {
      title: 'Max Drawdown',
      value: summary ? formatCurrency(Math.abs(summary.maxDrawdown)) : '—',
      icon: <AlertTriangle size={18} />,
      trend: 'down' as const,
      trendValue: summary?.maxDrawdown ? 'Peak to trough' : undefined,
      iconBg: 'var(--warning-dim)',
    },
    {
      title: 'Expectancy',
      value: summary ? formatCurrency(summary.expectancy) : '—',
      icon: <BarChart3 size={18} />,
      trend: (summary?.expectancy ?? 0) >= 0 ? 'up' as const : 'down' as const,
      trendValue: summary ? 'Per trade avg' : undefined,
      iconBg: 'var(--accent-dim)',
    },
  ];

  return (
    <div className="page-container animate-fade-in" style={{ paddingBottom: 40 }}>
      {/* ── Header ── */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 28 }}>
        <div>
          <h1 style={{ fontSize: 28, fontWeight: 700, color: 'var(--text-primary)', marginBottom: 4 }}>
            Dashboard
          </h1>
          <p style={{ fontSize: 14, color: 'var(--text-secondary)' }}>
            Your trading performance at a glance
          </p>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          {/* Period Selector */}
          <div className="tabs-list">
            {PERIODS.map(p => (
              <button
                key={p.value}
                className={`tab-trigger ${period === p.value ? 'active' : ''}`}
                onClick={() => setPeriod(p.value)}
              >
                {p.label}
              </button>
            ))}
          </div>
          <button
            className="btn btn-secondary btn-icon"
            onClick={() => refetch()}
            title="Refresh data"
            style={{ position: 'relative' }}
          >
            <RefreshCw size={15} style={{ animation: isFetching ? 'spin 1s linear infinite' : 'none' }} />
          </button>
        </div>
      </div>

      {/* ── Error State ── */}
      {isError && !isLoading && (
        <div style={{
          background: 'var(--loss-dim)', border: '1px solid rgba(255,82,82,0.2)',
          borderRadius: 'var(--radius-lg)', padding: '16px 20px',
          display: 'flex', alignItems: 'center', gap: 12, marginBottom: 24,
        }}>
          <AlertTriangle size={18} color="var(--loss)" />
          <span style={{ fontSize: 14, color: 'var(--text-primary)' }}>
            Failed to load dashboard data. Please check your connection and try again.
          </span>
          <button className="btn btn-secondary btn-sm" style={{ marginLeft: 'auto' }} onClick={() => refetch()}>
            Retry
          </button>
        </div>
      )}

      {/* ── Empty State ── */}
      {isEmpty && <EmptyState />}

      {/* ── Main Content ── */}
      {!isEmpty && (
        <>
          {/* KPI Grid */}
          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(4, 1fr)',
            gap: 16,
            marginBottom: 24,
          }}>
            {kpiCards.map((card, idx) => (
              <KPICard
                key={idx}
                {...card}
                loading={isLoading}
              />
            ))}
          </div>

          {/* Charts Row 1: Equity Curve + Monthly Returns */}
          <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: 16, marginBottom: 16 }}>
            {/* Equity Curve */}
            <div className="chart-container">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
                <div>
                  <h3 style={{ fontSize: 15, fontWeight: 600, color: 'var(--text-primary)' }}>Equity Curve</h3>
                  <p style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 2 }}>Portfolio value over time</p>
                </div>
                {!isLoading && data?.equityCurve?.length && (
                  <div className={`badge ${(data.equityCurve[data.equityCurve.length - 1]?.pnl ?? 0) >= 0 ? 'badge-profit' : 'badge-loss'}`}>
                    {(data.equityCurve[data.equityCurve.length - 1]?.pnl ?? 0) >= 0 ? '▲' : '▼'}&nbsp;
                    {formatCurrency(Math.abs(data.equityCurve[data.equityCurve.length - 1]?.pnl ?? 0))} today
                  </div>
                )}
              </div>
              {isLoading ? (
                <ChartSkeleton height={240} />
              ) : (
                <ResponsiveContainer width="100%" height={240}>
                  <AreaChart data={data?.equityCurve ?? []} margin={{ top: 4, right: 4, left: 0, bottom: 0 }}>
                    <defs>
                      <linearGradient id="equityGradient" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="var(--accent)" stopOpacity={0.25} />
                        <stop offset="95%" stopColor="var(--accent)" stopOpacity={0} />
                      </linearGradient>
                      <linearGradient id="equityGradientLoss" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="var(--loss)" stopOpacity={0.2} />
                        <stop offset="95%" stopColor="var(--loss)" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <XAxis
                      dataKey="date"
                      tick={{ fontSize: 11, fill: 'var(--text-muted)' }}
                      tickLine={false}
                      axisLine={false}
                      tickFormatter={(v) => {
                        try { return formatDate(v, 'dd MMM'); } catch { return v; }
                      }}
                      interval="preserveStartEnd"
                    />
                    <YAxis
                      tick={{ fontSize: 11, fill: 'var(--text-muted)' }}
                      tickLine={false}
                      axisLine={false}
                      tickFormatter={(v) => formatCurrency(v)}
                      width={80}
                    />
                    <Tooltip content={<CustomTooltip />} />
                    <Area
                      type="monotone"
                      dataKey="equity"
                      name="Equity"
                      stroke="var(--accent)"
                      strokeWidth={2}
                      fill="url(#equityGradient)"
                      dot={false}
                      activeDot={{ r: 5, fill: 'var(--accent)', strokeWidth: 0 }}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              )}
            </div>

            {/* Monthly Returns */}
            <div className="chart-container">
              <div style={{ marginBottom: 20 }}>
                <h3 style={{ fontSize: 15, fontWeight: 600, color: 'var(--text-primary)' }}>Monthly Returns</h3>
                <p style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 2 }}>P&L by month</p>
              </div>
              {isLoading ? (
                <ChartSkeleton height={240} />
              ) : (
                <ResponsiveContainer width="100%" height={240}>
                  <BarChart data={data?.monthlyReturns ?? []} margin={{ top: 4, right: 4, left: 0, bottom: 0 }}>
                    <XAxis
                      dataKey="month"
                      tick={{ fontSize: 11, fill: 'var(--text-muted)' }}
                      tickLine={false}
                      axisLine={false}
                    />
                    <YAxis
                      tick={{ fontSize: 11, fill: 'var(--text-muted)' }}
                      tickLine={false}
                      axisLine={false}
                      tickFormatter={(v) => formatCurrency(v)}
                      width={72}
                    />
                    <Tooltip content={<CustomTooltip />} />
                    <Bar
                      dataKey="return"
                      name="Return"
                      radius={[4, 4, 0, 0]}
                      maxBarSize={40}
                    >
                      {(data?.monthlyReturns ?? []).map((entry, index) => (
                        <Cell
                          key={`cell-${index}`}
                          fill={entry.return >= 0 ? 'var(--profit)' : 'var(--loss)'}
                          opacity={0.85}
                        />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              )}
            </div>
          </div>

          {/* Charts Row 2: Market Distribution + Recent Trades */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 2fr', gap: 16, marginBottom: 16 }}>
            {/* Market Distribution */}
            <div className="chart-container">
              <div style={{ marginBottom: 20 }}>
                <h3 style={{ fontSize: 15, fontWeight: 600, color: 'var(--text-primary)' }}>Market Distribution</h3>
                <p style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 2 }}>Trades by asset class</p>
              </div>
              {isLoading ? (
                <div style={{ display: 'flex', gap: 16, alignItems: 'center' }}>
                  <Skeleton width={160} height={160} style={{ borderRadius: '50%' }} />
                  <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 8 }}>
                    {Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} height={14} />)}
                  </div>
                </div>
              ) : (
                <>
                  <ResponsiveContainer width="100%" height={200}>
                    <PieChart>
                      <Pie
                        data={data?.marketDistribution ?? []}
                        dataKey="count"
                        nameKey="market"
                        cx="50%"
                        cy="50%"
                        outerRadius={80}
                        innerRadius={40}
                        labelLine={false}
                        label={renderCustomPieLabel}
                      >
                        {(data?.marketDistribution ?? []).map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={getMarketColor(entry.market)} />
                        ))}
                      </Pie>
                      <Tooltip
                        formatter={(value: number, name: string) => [value, name]}
                        contentStyle={{
                          background: 'var(--bg-elevated)',
                          border: '1px solid var(--border-strong)',
                          borderRadius: 'var(--radius-md)',
                          fontSize: 13,
                          fontFamily: 'var(--font-sans)',
                        }}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                  {/* Legend */}
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginTop: 8 }}>
                    {(data?.marketDistribution ?? []).map((item) => (
                      <div key={item.market} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                          <div style={{ width: 8, height: 8, borderRadius: '50%', background: getMarketColor(item.market), flexShrink: 0 }} />
                          <span style={{ fontSize: 12, color: 'var(--text-secondary)' }}>{item.market}</span>
                        </div>
                        <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
                          <span style={{ fontSize: 12, color: 'var(--text-muted)', fontFamily: 'var(--font-mono)' }}>{item.count}</span>
                          <span style={{ fontSize: 12, fontFamily: 'var(--font-mono)', color: item.pnl >= 0 ? 'var(--profit)' : 'var(--loss)' }}>
                            {formatCurrency(item.pnl)}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </>
              )}
            </div>

            {/* Recent Trades */}
            <div className="chart-container" style={{ padding: 0, overflow: 'hidden' }}>
              <div style={{ padding: '20px 20px 16px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid var(--border)' }}>
                <div>
                  <h3 style={{ fontSize: 15, fontWeight: 600, color: 'var(--text-primary)' }}>Recent Trades</h3>
                  <p style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 2 }}>Last 5 journaled trades</p>
                </div>
                <a
                  href="/trades"
                  style={{ fontSize: 12, color: 'var(--accent)', textDecoration: 'none', fontWeight: 500 }}
                >
                  View all →
                </a>
              </div>
              {isLoading ? (
                <div style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 12 }}>
                  {Array.from({ length: 5 }).map((_, i) => (
                    <div key={i} style={{ display: 'flex', gap: 12 }}>
                      <Skeleton width={36} height={36} style={{ borderRadius: 'var(--radius-md)', flexShrink: 0 }} />
                      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 6 }}>
                        <Skeleton height={14} width="60%" />
                        <Skeleton height={12} width="40%" />
                      </div>
                      <Skeleton height={20} width={80} />
                    </div>
                  ))}
                </div>
              ) : (
                <div style={{ overflowX: 'auto' }}>
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th>Symbol</th>
                        <th>Direction</th>
                        <th>Market</th>
                        <th>Entry Date</th>
                        <th>Status</th>
                        <th style={{ textAlign: 'right' }}>P&amp;L</th>
                        <th style={{ textAlign: 'right' }}>R:R</th>
                      </tr>
                    </thead>
                    <tbody>
                      {(data?.recentTrades ?? []).slice(0, 5).map((trade) => (
                        <tr key={trade.id} style={{ cursor: 'pointer' }}>
                          <td>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                              <div style={{
                                width: 32, height: 32, borderRadius: 'var(--radius-sm)',
                                background: trade.direction === 'LONG' ? 'var(--profit-dim)' : 'var(--loss-dim)',
                                display: 'flex', alignItems: 'center', justifyContent: 'center',
                              }}>
                                {trade.direction === 'LONG'
                                  ? <TrendingUp size={14} color="var(--profit)" />
                                  : <TrendingDown size={14} color="var(--loss)" />}
                              </div>
                              <span style={{ fontWeight: 600, fontSize: 13 }}>{trade.symbol}</span>
                            </div>
                          </td>
                          <td>
                            <span className={`badge ${trade.direction === 'LONG' ? 'badge-profit' : 'badge-loss'}`}>
                              {trade.direction}
                            </span>
                          </td>
                          <td>
                            <span style={{ fontSize: 12, color: getMarketColor(trade.market), fontWeight: 500 }}>
                              {trade.market}
                            </span>
                          </td>
                          <td style={{ color: 'var(--text-secondary)', fontSize: 12 }}>
                            {formatDate(trade.entryDate)}
                          </td>
                          <td>
                            <span className={`badge ${
                              trade.status === 'OPEN' ? 'badge-accent'
                              : trade.status === 'CLOSED' ? 'badge-neutral'
                              : 'badge-warning'
                            }`}>
                              {trade.status}
                            </span>
                          </td>
                          <td style={{ textAlign: 'right' }}>
                            {trade.pnl !== undefined && trade.pnl !== null ? (
                              <span
                                className={`num ${getPnLClass(trade.pnl)}`}
                                style={{ fontWeight: 600, fontSize: 13 }}
                              >
                                {trade.pnl >= 0 ? '+' : ''}{formatCurrency(trade.pnl)}
                              </span>
                            ) : (
                              <span style={{ color: 'var(--text-muted)', fontSize: 12 }}>Open</span>
                            )}
                          </td>
                          <td style={{ textAlign: 'right' }}>
                            {trade.riskReward !== undefined && trade.riskReward !== null ? (
                              <span
                                className="num"
                                style={{
                                  fontSize: 12, fontWeight: 600,
                                  color: trade.riskReward >= 2 ? 'var(--profit)' : trade.riskReward >= 1 ? 'var(--warning)' : 'var(--loss)',
                                }}
                              >
                                {trade.riskReward.toFixed(2)}R
                              </span>
                            ) : (
                              <span style={{ color: 'var(--text-muted)', fontSize: 12 }}>—</span>
                            )}
                          </td>
                        </tr>
                      ))}
                      {(data?.recentTrades ?? []).length === 0 && (
                        <tr>
                          <td colSpan={7} style={{ textAlign: 'center', padding: 32, color: 'var(--text-muted)', fontSize: 13 }}>
                            No trades in this period
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>

          {/* Performance Insight Strip */}
          {!isLoading && summary && (
            <div
              className="card animate-fade-in"
              style={{
                padding: '16px 24px',
                display: 'flex',
                alignItems: 'center',
                gap: 24,
                background: 'linear-gradient(135deg, rgba(0,212,170,0.06), rgba(68,138,255,0.06))',
                borderColor: 'rgba(0,212,170,0.15)',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexShrink: 0 }}>
                <Zap size={18} color="var(--accent)" />
                <span style={{ fontSize: 13, fontWeight: 600, color: 'var(--accent)' }}>AI Insight</span>
              </div>
              <p style={{ fontSize: 13, color: 'var(--text-secondary)', lineHeight: 1.5 }}>
                {summary.winRate >= 60
                  ? `Strong win rate of ${summary.winRate.toFixed(1)}% — focus on increasing position sizing on high-conviction setups to amplify your edge.`
                  : summary.winRate >= 50
                  ? `Win rate of ${summary.winRate.toFixed(1)}% is profitable. Review your losing trades to identify patterns and tighten your entry criteria.`
                  : `Win rate of ${summary.winRate.toFixed(1)}% needs improvement. Consider reducing trade frequency and focusing on only A+ setups.`}
              </p>
              <a href="/ai" style={{ marginLeft: 'auto', fontSize: 12, color: 'var(--accent)', fontWeight: 500, textDecoration: 'none', whiteSpace: 'nowrap', flexShrink: 0 }}>
                Full AI Report →
              </a>
            </div>
          )}
        </>
      )}

      {/* Inline spin keyframe for refresh icon */}
      <style>{`
        @keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
      `}</style>
    </div>
  );
}
