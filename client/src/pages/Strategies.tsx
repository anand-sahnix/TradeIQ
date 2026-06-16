import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '@/lib/api';
import { Plus, TrendingUp, Target, Edit, Trash2, BarChart3 } from 'lucide-react';
import toast from 'react-hot-toast';
import { formatCurrency } from '@/lib/utils';

const NewStrategyModal = ({ onClose, onSave }: { onClose: () => void; onSave: (d: any) => void }) => {
  const [form, setForm] = useState({ name: '', description: '', setupConditions: '', timeframes: [] as string[], markets: [] as string[] });
  const TIMEFRAMES = ['1m', '5m', '15m', '30m', '1h', '4h', '1D', '1W'];
  const MARKETS = ['STOCKS', 'OPTIONS', 'FUTURES', 'FOREX', 'CRYPTO', 'COMMODITIES', 'INDICES'];

  const toggle = (arr: string[], val: string, key: 'timeframes' | 'markets') => {
    setForm(f => ({ ...f, [key]: arr.includes(val) ? arr.filter(x => x !== val) : [...arr, val] }));
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content p-6" onClick={e => e.stopPropagation()}>
        <h3 className="text-lg font-semibold mb-4" style={{ color: 'var(--text-primary)' }}>Add Strategy</h3>
        <div className="space-y-4">
          <div className="form-group">
            <label className="form-label">Strategy Name *</label>
            <input className="form-input" placeholder="e.g. Breakout Momentum" value={form.name} onChange={e => setForm({...form, name: e.target.value})} />
          </div>
          <div className="form-group">
            <label className="form-label">Description</label>
            <textarea className="form-input" rows={2} placeholder="Brief description" value={form.description} onChange={e => setForm({...form, description: e.target.value})} />
          </div>
          <div className="form-group">
            <label className="form-label">Setup Conditions</label>
            <textarea className="form-input" rows={3} placeholder="Entry criteria, confirmation signals, etc." value={form.setupConditions} onChange={e => setForm({...form, setupConditions: e.target.value})} />
          </div>
          <div className="form-group">
            <label className="form-label">Timeframes</label>
            <div className="flex flex-wrap gap-2 mt-1">
              {TIMEFRAMES.map(tf => (
                <button key={tf} type="button" onClick={() => toggle(form.timeframes, tf, 'timeframes')}
                  className="px-3 py-1 rounded-md text-xs font-medium transition-all"
                  style={{
                    background: form.timeframes.includes(tf) ? 'var(--accent-dim)' : 'var(--bg-hover)',
                    color: form.timeframes.includes(tf) ? 'var(--accent)' : 'var(--text-secondary)',
                    border: `1px solid ${form.timeframes.includes(tf) ? 'rgba(0,212,170,0.3)' : 'var(--border)'}`,
                    cursor: 'pointer',
                  }}>
                  {tf}
                </button>
              ))}
            </div>
          </div>
          <div className="form-group">
            <label className="form-label">Markets</label>
            <div className="flex flex-wrap gap-2 mt-1">
              {MARKETS.map(m => (
                <button key={m} type="button" onClick={() => toggle(form.markets, m, 'markets')}
                  className="px-3 py-1 rounded-md text-xs font-medium transition-all"
                  style={{
                    background: form.markets.includes(m) ? 'var(--accent-dim)' : 'var(--bg-hover)',
                    color: form.markets.includes(m) ? 'var(--accent)' : 'var(--text-secondary)',
                    border: `1px solid ${form.markets.includes(m) ? 'rgba(0,212,170,0.3)' : 'var(--border)'}`,
                    cursor: 'pointer',
                  }}>
                  {m}
                </button>
              ))}
            </div>
          </div>
        </div>
        <div className="flex gap-3 mt-6">
          <button className="btn btn-secondary flex-1" onClick={onClose}>Cancel</button>
          <button className="btn btn-primary flex-1" onClick={() => onSave(form)} disabled={!form.name}>
            Create Strategy
          </button>
        </div>
      </div>
    </div>
  );
};

export const Strategies: React.FC = () => {
  const [showModal, setShowModal] = useState(false);
  const queryClient = useQueryClient();

  const { data: strategies = [], isLoading } = useQuery({
    queryKey: ['strategies-performance'],
    queryFn: () => api.get('/analytics/strategies').then(r => r.data.data || []),
  });

  const createMutation = useMutation({
    mutationFn: (data: any) => api.post('/strategies', data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['strategies-performance'] });
      setShowModal(false);
      toast.success('Strategy added!');
    },
    onError: (e: any) => toast.error(e.response?.data?.message || 'Failed'),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => api.delete(`/strategies/${id}`),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['strategies-performance'] }); toast.success('Strategy deleted'); },
  });

  const totalPnl = strategies.reduce((s: number, st: any) => s + st.netPnl, 0);
  const bestStrategy = strategies.reduce((b: any, s: any) => (!b || s.netPnl > b.netPnl ? s : b), null);

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-semibold" style={{ color: 'var(--text-primary)' }}>Strategy Analyzer</h2>
          <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>Track and compare your trading strategies</p>
        </div>
        <button onClick={() => setShowModal(true)} className="btn btn-primary">
          <Plus size={16} /> New Strategy
        </button>
      </div>

      {/* Overview Cards */}
      {strategies.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="kpi-card">
            <div className="flex items-center gap-2 mb-2">
              <BarChart3 size={16} style={{ color: 'var(--accent)' }} />
              <span className="text-xs" style={{ color: 'var(--text-muted)' }}>TOTAL STRATEGIES</span>
            </div>
            <div className="text-2xl font-bold num" style={{ color: 'var(--text-primary)' }}>{strategies.length}</div>
          </div>
          <div className="kpi-card">
            <div className="flex items-center gap-2 mb-2">
              <TrendingUp size={16} style={{ color: 'var(--profit)' }} />
              <span className="text-xs" style={{ color: 'var(--text-muted)' }}>COMBINED P&L</span>
            </div>
            <div className={`text-2xl font-bold num ${totalPnl >= 0 ? 'profit' : 'loss'}`}>
              {totalPnl >= 0 ? '+' : ''}{formatCurrency(totalPnl)}
            </div>
          </div>
          {bestStrategy && (
            <div className="kpi-card">
              <div className="flex items-center gap-2 mb-2">
                <Target size={16} style={{ color: 'var(--warning)' }} />
                <span className="text-xs" style={{ color: 'var(--text-muted)' }}>BEST STRATEGY</span>
              </div>
              <div className="text-lg font-bold" style={{ color: 'var(--text-primary)' }}>{bestStrategy.name}</div>
              <div className="text-sm profit num">+{formatCurrency(bestStrategy.netPnl)}</div>
            </div>
          )}
        </div>
      )}

      {/* Strategy Table */}
      {isLoading ? (
        <div className="skeleton" style={{ height: 300 }} />
      ) : strategies.length > 0 ? (
        <div className="chart-container overflow-x-auto">
          <table className="data-table">
            <thead>
              <tr>
                <th>Strategy</th>
                <th>Trades</th>
                <th>Win Rate</th>
                <th>Net P&L</th>
                <th>Profit Factor</th>
                <th>Avg R:R</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {strategies.map((s: any) => (
                <tr key={s.id}>
                  <td>
                    <div>
                      <div className="font-medium" style={{ color: 'var(--text-primary)' }}>{s.name}</div>
                      {s.description && (
                        <div className="text-xs" style={{ color: 'var(--text-muted)' }}>{s.description.slice(0, 40)}...</div>
                      )}
                    </div>
                  </td>
                  <td style={{ color: 'var(--text-secondary)' }}>{s.totalTrades}</td>
                  <td>
                    <div className="flex items-center gap-2">
                      <div className="w-12 progress-bar">
                        <div className="progress-fill" style={{
                          width: `${s.winRate}%`,
                          background: s.winRate >= 50 ? 'var(--gradient-profit)' : 'var(--gradient-loss)',
                        }} />
                      </div>
                      <span className={s.winRate >= 50 ? 'profit' : 'loss'}>{s.winRate.toFixed(1)}%</span>
                    </div>
                  </td>
                  <td className={`num ${s.netPnl >= 0 ? 'profit' : 'loss'}`}>
                    {s.netPnl >= 0 ? '+' : ''}{formatCurrency(s.netPnl)}
                  </td>
                  <td>
                    <span className={s.profitFactor >= 1 ? 'profit' : 'loss'}>
                      {s.profitFactor.toFixed(2)}
                    </span>
                  </td>
                  <td className="num" style={{ color: 'var(--text-secondary)' }}>{s.avgRR.toFixed(2)}R</td>
                  <td>
                    <button onClick={() => deleteMutation.mutate(s.id)} className="btn btn-icon btn-ghost"
                      style={{ color: 'var(--text-muted)' }}>
                      <Trash2 size={13} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="card p-12 text-center">
          <TrendingUp size={40} style={{ color: 'var(--text-muted)', margin: '0 auto 12px', opacity: 0.4 }} />
          <h3 className="font-semibold mb-2" style={{ color: 'var(--text-primary)' }}>No Strategies Yet</h3>
          <p className="text-sm mb-4" style={{ color: 'var(--text-secondary)' }}>
            Create strategies to track performance per setup
          </p>
          <button onClick={() => setShowModal(true)} className="btn btn-primary">
            <Plus size={16} /> Add First Strategy
          </button>
        </div>
      )}

      {showModal && (
        <NewStrategyModal onClose={() => setShowModal(false)} onSave={d => createMutation.mutate(d)} />
      )}
    </div>
  );
};

export default Strategies;
