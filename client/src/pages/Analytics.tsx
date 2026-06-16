import React, { useState } from 'react';
import {
  AreaChart, Area, BarChart, Bar, ResponsiveContainer,
  XAxis, YAxis, Tooltip, CartesianGrid, LineChart, Line,
  ScatterChart, Scatter, Legend,
} from 'recharts';
import { useQuery } from '@tanstack/react-query';
import { analyticsApi } from '@/lib/api';
import { formatCurrency, formatPercent } from '@/lib/utils';
import {
  TrendingUp, TrendingDown, Clock, Calendar,
  BarChart3, Brain,
} from 'lucide-react';

const TABS = ['Performance', 'Time Analysis', 'Psychology', 'Risk'];

const CustomTooltip = ({ active, payload, label, type = 'currency' }: any) => {
  if (!active || !payload?.length) return null;
  return (
    <div className="card-elevated p-3 text-sm" style={{ minWidth: 140 }}>
      <p style={{ color: 'var(--text-muted)', fontSize: 11, marginBottom: 4 }}>{label}</p>
      {payload.map((p: any, i: number) => (
        <p key={i} style={{ color: p.color || 'var(--text-primary)', fontFamily: 'var(--font-mono)' }}>
          {p.name}: {type === 'currency' ? formatCurrency(p.value) : type === 'percent' ? formatPercent(p.value) : p.value}
        </p>
      ))}
    </div>
  );
};

export const Analytics: React.FC = () => {
  const [activeTab, setActiveTab] = useState(0);

  const { data: performanceData, isLoading } = useQuery({
    queryKey: ['performance'],
    queryFn: () => analyticsApi.getPerformance().then(r => r.data.data),
  });

  const { data: strategyData } = useQuery({
    queryKey: ['strategy-performance'],
    queryFn: () => analyticsApi.getStrategyPerformance().then(r => r.data.data),
  });

  const { data: dashData } = useQuery({
    queryKey: ['dashboard', '1y'],
    queryFn: () => analyticsApi.getDashboard('1y').then(r => r.data.data),
  });

  if (isLoading) {
    return (
      <div className="space-y-4 animate-fade-in">
        {[1, 2].map(i => (
          <div key={i} className="skeleton" style={{ height: 300 }} />
        ))}
      </div>
    );
  }

  const { dayAnalysis = [], hourAnalysis = [], emotionAnalysis = [] } = performanceData || {};
  const strategies = strategyData || [];
  const equityCurve = dashData?.equityCurve || [];
  const monthlyReturns = dashData?.monthlyReturns || [];

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Tab Bar */}
      <div className="tabs-list">
        {TABS.map((tab, i) => (
          <button
            key={tab}
            onClick={() => setActiveTab(i)}
            className={`tab-trigger ${activeTab === i ? 'active' : ''}`}
          >
            {tab}
          </button>
        ))}
      </div>

      {/* Performance Tab */}
      {activeTab === 0 && (
        <div className="space-y-6">
          {/* Equity Curve */}
          <div className="chart-container">
            <h3 className="font-semibold mb-4" style={{ color: 'var(--text-primary)' }}>
              Equity Curve (1 Year)
            </h3>
            <ResponsiveContainer width="100%" height={300}>
              <AreaChart data={equityCurve}>
                <defs>
                  <linearGradient id="eqGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#00d4aa" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#00d4aa" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                <XAxis dataKey="date" tickFormatter={v => new Date(v).toLocaleDateString('en', { month: 'short', day: 'numeric' })}
                  tick={{ fill: 'var(--text-muted)', fontSize: 11 }} axisLine={false} tickLine={false} />
                <YAxis tickFormatter={v => `₹${(v / 1000).toFixed(0)}k`}
                  tick={{ fill: 'var(--text-muted)', fontSize: 11 }} axisLine={false} tickLine={false} />
                <Tooltip content={<CustomTooltip type="currency" />} />
                <Area type="monotone" dataKey="equity" name="Equity" stroke="#00d4aa"
                  strokeWidth={2} fill="url(#eqGradient)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>

          {/* Monthly Returns */}
          <div className="chart-container">
            <h3 className="font-semibold mb-4" style={{ color: 'var(--text-primary)' }}>
              Monthly P&L
            </h3>
            <ResponsiveContainer width="100%" height={250}>
              <BarChart data={monthlyReturns}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
                <XAxis dataKey="month" tick={{ fill: 'var(--text-muted)', fontSize: 11 }} axisLine={false} tickLine={false} />
                <YAxis tickFormatter={v => `₹${(v / 1000).toFixed(0)}k`}
                  tick={{ fill: 'var(--text-muted)', fontSize: 11 }} axisLine={false} tickLine={false} />
                <Tooltip content={<CustomTooltip type="currency" />} />
                <Bar dataKey="pnl" name="P&L" radius={[4, 4, 0, 0]}>
                  {monthlyReturns.map((entry: any, index: number) => (
                    <rect key={index} fill={entry.pnl >= 0 ? '#00c853' : '#ff5252'} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>

          {/* Strategy Comparison */}
          {strategies.length > 0 && (
            <div className="chart-container">
              <h3 className="font-semibold mb-4" style={{ color: 'var(--text-primary)' }}>
                Strategy Comparison
              </h3>
              <div className="overflow-x-auto">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Strategy</th>
                      <th>Trades</th>
                      <th>Win Rate</th>
                      <th>Net P&L</th>
                      <th>Profit Factor</th>
                      <th>Avg RR</th>
                    </tr>
                  </thead>
                  <tbody>
                    {strategies.map((s: any) => (
                      <tr key={s.id}>
                        <td style={{ fontWeight: 500 }}>{s.name}</td>
                        <td style={{ color: 'var(--text-secondary)' }}>{s.totalTrades}</td>
                        <td>
                          <span className={s.winRate >= 50 ? 'profit' : 'loss'}>
                            {s.winRate.toFixed(1)}%
                          </span>
                        </td>
                        <td className={`num ${s.netPnl >= 0 ? 'profit' : 'loss'}`}>
                          {s.netPnl >= 0 ? '+' : ''}{formatCurrency(s.netPnl)}
                        </td>
                        <td>
                          <span className={s.profitFactor >= 1 ? 'profit' : 'loss'}>
                            {s.profitFactor.toFixed(2)}
                          </span>
                        </td>
                        <td className="num" style={{ color: 'var(--text-secondary)' }}>
                          {s.avgRR.toFixed(2)}R
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Time Analysis Tab */}
      {activeTab === 1 && (
        <div className="space-y-6">
          {/* Day of Week */}
          <div className="chart-container">
            <div className="flex items-center gap-2 mb-4">
              <Calendar size={18} style={{ color: 'var(--accent)' }} />
              <h3 className="font-semibold" style={{ color: 'var(--text-primary)' }}>
                Day of Week Performance
              </h3>
            </div>
            <ResponsiveContainer width="100%" height={250}>
              <BarChart data={dayAnalysis}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
                <XAxis dataKey="day" tickFormatter={v => v.slice(0, 3)}
                  tick={{ fill: 'var(--text-muted)', fontSize: 11 }} axisLine={false} tickLine={false} />
                <YAxis yAxisId="pnl" tickFormatter={v => `₹${(v/1000).toFixed(0)}k`}
                  tick={{ fill: 'var(--text-muted)', fontSize: 11 }} axisLine={false} tickLine={false} />
                <YAxis yAxisId="wr" orientation="right" tickFormatter={v => `${v}%`}
                  tick={{ fill: 'var(--text-muted)', fontSize: 11 }} axisLine={false} tickLine={false} />
                <Tooltip content={<CustomTooltip type="mixed" />} />
                <Legend />
                <Bar yAxisId="pnl" dataKey="pnl" name="Net P&L" fill="#00d4aa" radius={[4,4,0,0]} />
                <Line yAxisId="wr" type="monotone" dataKey="winRate" name="Win Rate %" stroke="#ffb300" strokeWidth={2} dot={false} />
              </BarChart>
            </ResponsiveContainer>
          </div>

          {/* Hour Analysis */}
          <div className="chart-container">
            <div className="flex items-center gap-2 mb-4">
              <Clock size={18} style={{ color: 'var(--accent)' }} />
              <h3 className="font-semibold" style={{ color: 'var(--text-primary)' }}>
                Best Trading Hours
              </h3>
            </div>
            <ResponsiveContainer width="100%" height={200}>
              <BarChart data={hourAnalysis.filter((h: any) => h.count > 0)}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
                <XAxis dataKey="label" tick={{ fill: 'var(--text-muted)', fontSize: 10 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fill: 'var(--text-muted)', fontSize: 11 }} axisLine={false} tickLine={false} />
                <Tooltip content={<CustomTooltip type="count" />} />
                <Bar dataKey="count" name="Trades" fill="#448aff" radius={[4,4,0,0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      {/* Psychology Tab */}
      {activeTab === 2 && (
        <div className="space-y-6">
          <div className="chart-container">
            <div className="flex items-center gap-2 mb-6">
              <Brain size={18} style={{ color: 'var(--accent)' }} />
              <h3 className="font-semibold" style={{ color: 'var(--text-primary)' }}>
                Emotion vs Performance
              </h3>
            </div>

            {emotionAnalysis.length === 0 ? (
              <div className="text-center py-12" style={{ color: 'var(--text-muted)' }}>
                <Brain size={40} style={{ margin: '0 auto 12px', opacity: 0.4 }} />
                <p>No emotion data yet. Start tracking your emotions when adding trades.</p>
              </div>
            ) : (
              <div className="space-y-3">
                {emotionAnalysis.map((e: any) => (
                  <div key={e.emotion} className="flex items-center gap-4">
                    <div className="w-28 text-sm font-medium flex items-center gap-2"
                      style={{ color: 'var(--text-secondary)' }}>
                      <span>{e.emotion.charAt(0) + e.emotion.slice(1).toLowerCase()}</span>
                    </div>
                    <div className="flex-1">
                      <div className="progress-bar">
                        <div
                          className="progress-fill"
                          style={{
                            width: `${e.winRate}%`,
                            background: e.winRate >= 50 ? 'var(--gradient-profit)' : 'var(--gradient-loss)',
                          }}
                        />
                      </div>
                    </div>
                    <div className="w-16 text-right num text-sm" style={{ color: 'var(--text-secondary)' }}>
                      {e.winRate.toFixed(0)}% WR
                    </div>
                    <div className={`w-20 text-right num text-sm ${e.pnl >= 0 ? 'profit' : 'loss'}`}>
                      {e.pnl >= 0 ? '+' : ''}{formatCurrency(e.pnl)}
                    </div>
                    <div className="w-12 text-right text-xs" style={{ color: 'var(--text-muted)' }}>
                      {e.count} trades
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Risk Tab */}
      {activeTab === 3 && (
        <div className="chart-container">
          <div className="flex items-center gap-2 mb-4">
            <BarChart3 size={18} style={{ color: 'var(--accent)' }} />
            <h3 className="font-semibold" style={{ color: 'var(--text-primary)' }}>
              Drawdown Curve
            </h3>
          </div>
          <ResponsiveContainer width="100%" height={300}>
            <AreaChart data={equityCurve}>
              <defs>
                <linearGradient id="ddGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#ff5252" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="#ff5252" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
              <XAxis dataKey="date" tickFormatter={v => new Date(v).toLocaleDateString('en', { month: 'short', day: 'numeric' })}
                tick={{ fill: 'var(--text-muted)', fontSize: 11 }} axisLine={false} tickLine={false} />
              <YAxis tickFormatter={v => `${v.toFixed(1)}%`}
                tick={{ fill: 'var(--text-muted)', fontSize: 11 }} axisLine={false} tickLine={false} />
              <Tooltip content={<CustomTooltip type="percent" />} />
              <Area type="monotone" dataKey="drawdown" name="Drawdown" stroke="#ff5252"
                strokeWidth={2} fill="url(#ddGradient)" />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      )}
    </div>
  );
};

export default Analytics;
