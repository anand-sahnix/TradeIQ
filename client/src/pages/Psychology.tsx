import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { analyticsApi } from '@/lib/api';
import { Brain, TrendingUp, TrendingDown, Meh, Smile, Frown, AlertCircle } from 'lucide-react';
import { RadarChart, Radar, PolarGrid, PolarAngleAxis, ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid } from 'recharts';
import { getEmotionEmoji, formatCurrency } from '@/lib/utils';

const emotionColors: Record<string, string> = {
  CALM: '#00d4aa', CONFIDENT: '#00c853', NEUTRAL: '#8892a4',
  ANXIOUS: '#ffb300', FEARFUL: '#ff7043', GREEDY: '#e040fb',
  EXCITED: '#00bcd4', FRUSTRATED: '#ff5252', FOMO: '#ff1744', REVENGE: '#b71c1c',
};

export const Psychology: React.FC = () => {
  const { data, isLoading } = useQuery({
    queryKey: ['performance'],
    queryFn: () => analyticsApi.getPerformance().then(r => r.data.data),
  });

  const emotions = data?.emotionAnalysis || [];
  const bestEmotion = emotions.reduce((best: any, e: any) => (!best || e.winRate > best.winRate ? e : best), null);
  const worstEmotion = emotions.reduce((worst: any, e: any) => (!worst || e.winRate < worst.winRate ? e : worst), null);

  const radarData = emotions.map((e: any) => ({
    emotion: e.emotion.charAt(0) + e.emotion.slice(1).toLowerCase(),
    winRate: e.winRate,
    count: e.count,
  }));

  if (isLoading) {
    return (
      <div className="space-y-4">
        {[1,2,3].map(i => <div key={i} className="skeleton" style={{ height: 200 }} />)}
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div
        className="rounded-xl p-6 relative overflow-hidden"
        style={{ background: 'linear-gradient(135deg, rgba(68,138,255,0.1), rgba(224,64,251,0.08))', border: '1px solid rgba(68,138,255,0.2)' }}
      >
        <div className="absolute right-6 top-6 opacity-10">
          <Brain size={80} style={{ color: '#448aff' }} />
        </div>
        <h2 className="text-lg font-bold mb-1" style={{ color: 'var(--text-primary)' }}>Psychology Tracker</h2>
        <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>
          Understand how your emotions affect your trading performance
        </p>
      </div>

      {/* Insights */}
      {emotions.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div
            className="card p-4 flex items-center gap-4"
            style={{ borderColor: 'rgba(0,200,83,0.3)', background: 'rgba(0,200,83,0.05)' }}
          >
            <div className="w-12 h-12 rounded-xl flex items-center justify-center text-2xl" style={{ background: 'var(--profit-dim)' }}>
              {getEmotionEmoji(bestEmotion?.emotion || '')}
            </div>
            <div>
              <p className="text-xs font-medium" style={{ color: 'var(--text-muted)' }}>BEST TRADING EMOTION</p>
              <p className="font-semibold" style={{ color: 'var(--profit)' }}>
                {bestEmotion?.emotion?.charAt(0) + (bestEmotion?.emotion?.slice(1).toLowerCase() || '')}
              </p>
              <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>{bestEmotion?.winRate?.toFixed(1)}% win rate</p>
            </div>
          </div>
          <div
            className="card p-4 flex items-center gap-4"
            style={{ borderColor: 'rgba(255,82,82,0.3)', background: 'rgba(255,82,82,0.05)' }}
          >
            <div className="w-12 h-12 rounded-xl flex items-center justify-center text-2xl" style={{ background: 'var(--loss-dim)' }}>
              {getEmotionEmoji(worstEmotion?.emotion || '')}
            </div>
            <div>
              <p className="text-xs font-medium" style={{ color: 'var(--text-muted)' }}>AVOID TRADING WHEN</p>
              <p className="font-semibold" style={{ color: 'var(--loss)' }}>
                {worstEmotion?.emotion?.charAt(0) + (worstEmotion?.emotion?.slice(1).toLowerCase() || '')}
              </p>
              <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>{worstEmotion?.winRate?.toFixed(1)}% win rate</p>
            </div>
          </div>
        </div>
      )}

      {/* Radar Chart */}
      {radarData.length > 2 && (
        <div className="chart-container">
          <h3 className="font-semibold mb-4" style={{ color: 'var(--text-primary)' }}>Emotion Win Rate Map</h3>
          <ResponsiveContainer width="100%" height={300}>
            <RadarChart data={radarData}>
              <PolarGrid stroke="var(--border)" />
              <PolarAngleAxis dataKey="emotion" tick={{ fill: 'var(--text-muted)', fontSize: 11 }} />
              <Radar name="Win Rate %" dataKey="winRate" stroke="var(--accent)" fill="var(--accent)" fillOpacity={0.2} />
            </RadarChart>
          </ResponsiveContainer>
        </div>
      )}

      {/* Emotion Detail Table */}
      {emotions.length > 0 ? (
        <div className="chart-container">
          <h3 className="font-semibold mb-4" style={{ color: 'var(--text-primary)' }}>Emotion Performance Breakdown</h3>
          <div className="overflow-x-auto">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Emotion</th>
                  <th>Trades</th>
                  <th>Win Rate</th>
                  <th>Net P&L</th>
                  <th>Avg P&L/Trade</th>
                </tr>
              </thead>
              <tbody>
                {emotions.map((e: any) => (
                  <tr key={e.emotion}>
                    <td>
                      <div className="flex items-center gap-2">
                        <span className="text-lg">{getEmotionEmoji(e.emotion)}</span>
                        <span style={{ color: 'var(--text-primary)', fontWeight: 500 }}>
                          {e.emotion.charAt(0) + e.emotion.slice(1).toLowerCase()}
                        </span>
                      </div>
                    </td>
                    <td style={{ color: 'var(--text-secondary)' }}>{e.count}</td>
                    <td>
                      <div className="flex items-center gap-2">
                        <div className="w-16 progress-bar">
                          <div className="progress-fill" style={{
                            width: `${e.winRate}%`,
                            background: e.winRate >= 50 ? 'var(--gradient-profit)' : 'var(--gradient-loss)',
                          }} />
                        </div>
                        <span className={e.winRate >= 50 ? 'profit' : 'loss'}>{e.winRate.toFixed(1)}%</span>
                      </div>
                    </td>
                    <td className={`num ${e.pnl >= 0 ? 'profit' : 'loss'}`}>
                      {e.pnl >= 0 ? '+' : ''}{formatCurrency(e.pnl)}
                    </td>
                    <td className="num" style={{ color: 'var(--text-secondary)' }}>
                      {formatCurrency(e.pnl / e.count)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="card p-12 text-center">
          <Brain size={40} style={{ color: 'var(--text-muted)', margin: '0 auto 12px', opacity: 0.4 }} />
          <h3 className="font-semibold mb-2" style={{ color: 'var(--text-primary)' }}>No Psychology Data Yet</h3>
          <p className="text-sm" style={{ color: 'var(--text-secondary)', maxWidth: 380, margin: '0 auto' }}>
            Start tracking your emotions when logging trades. This section will show you how your emotional state impacts performance.
          </p>
        </div>
      )}
    </div>
  );
};

export default Psychology;
