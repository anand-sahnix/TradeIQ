import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '@/lib/api';
import {
  Target, Plus, CheckCircle, XCircle, Pause,
  TrendingUp, AlertTriangle, Award, Trash2, Edit,
} from 'lucide-react';
import { formatCurrency, formatDate, formatPercent } from '@/lib/utils';
import toast from 'react-hot-toast';

const GOAL_TYPES = [
  'PROFIT_TARGET', 'WIN_RATE', 'RISK_LIMIT', 'MAX_DAILY_LOSS',
  'MAX_DRAWDOWN', 'TRADE_COUNT', 'CONSISTENCY',
];
const PERIODS = ['DAILY', 'WEEKLY', 'MONTHLY', 'QUARTERLY', 'YEARLY'];

const statusConfig: Record<string, { color: string; bg: string; Icon: any }> = {
  ACTIVE: { color: 'var(--accent)', bg: 'var(--accent-dim)', Icon: TrendingUp },
  COMPLETED: { color: 'var(--profit)', bg: 'var(--profit-dim)', Icon: CheckCircle },
  FAILED: { color: 'var(--loss)', bg: 'var(--loss-dim)', Icon: XCircle },
  PAUSED: { color: 'var(--warning)', bg: 'var(--warning-dim)', Icon: Pause },
};

const GoalCard = ({ goal, onDelete }: { goal: any; onDelete: (id: string) => void }) => {
  const progress = Math.min(100, (Number(goal.currentValue) / Number(goal.targetValue)) * 100);
  const cfg = statusConfig[goal.status] || statusConfig.ACTIVE;
  const StatusIcon = cfg.Icon;

  const formatValue = (v: number, type: string) => {
    if (type.includes('RATE') || type.includes('DRAWDOWN') || type === 'CONSISTENCY') return `${v}%`;
    if (type === 'TRADE_COUNT') return `${v} trades`;
    return formatCurrency(v);
  };

  return (
    <div className="kpi-card">
      <div className="flex items-start justify-between mb-3">
        <div className="flex items-center gap-2">
          <div
            className="w-8 h-8 rounded-lg flex items-center justify-center"
            style={{ background: cfg.bg }}
          >
            <StatusIcon size={15} style={{ color: cfg.color }} />
          </div>
          <div>
            <h4 className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>{goal.title}</h4>
            <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
              {goal.period} · Due {formatDate(goal.endDate)}
            </p>
          </div>
        </div>
        <button
          onClick={() => onDelete(goal.id)}
          className="btn btn-icon btn-ghost"
          style={{ color: 'var(--text-muted)' }}
        >
          <Trash2 size={13} />
        </button>
      </div>

      <div className="mb-3">
        <div className="flex justify-between text-xs mb-1.5">
          <span style={{ color: 'var(--text-muted)' }}>Progress</span>
          <span className="num font-medium" style={{ color: cfg.color }}>
            {formatValue(Number(goal.currentValue), goal.type)} / {formatValue(Number(goal.targetValue), goal.type)}
          </span>
        </div>
        <div className="progress-bar">
          <div
            className="progress-fill"
            style={{
              width: `${progress}%`,
              background: goal.status === 'COMPLETED' ? 'var(--gradient-profit)' :
                          goal.status === 'FAILED' ? 'var(--gradient-loss)' : 'var(--gradient-accent)',
            }}
          />
        </div>
      </div>

      <div className="flex items-center justify-between">
        <span
          className="badge"
          style={{ background: cfg.bg, color: cfg.color, border: `1px solid ${cfg.color}30` }}
        >
          {goal.status}
        </span>
        <span className="text-xs num font-bold" style={{ color: cfg.color }}>
          {progress.toFixed(0)}%
        </span>
      </div>
    </div>
  );
};

const NewGoalModal = ({ onClose, onSave }: { onClose: () => void; onSave: (data: any) => void }) => {
  const [form, setForm] = useState({
    type: 'PROFIT_TARGET',
    title: '',
    targetValue: '',
    period: 'MONTHLY',
    startDate: new Date().toISOString().slice(0, 10),
    endDate: new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10),
  });

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content p-6" onClick={e => e.stopPropagation()}>
        <h3 className="text-lg font-semibold mb-4" style={{ color: 'var(--text-primary)' }}>
          Set New Goal
        </h3>
        <div className="space-y-4">
          <div className="form-group">
            <label className="form-label">Goal Type</label>
            <select className="form-input form-select" value={form.type} onChange={e => setForm({ ...form, type: e.target.value })}>
              {GOAL_TYPES.map(t => <option key={t} value={t}>{t.replace(/_/g, ' ')}</option>)}
            </select>
          </div>
          <div className="form-group">
            <label className="form-label">Title</label>
            <input className="form-input" placeholder="e.g. Hit ₹50,000 profit this month" value={form.title}
              onChange={e => setForm({ ...form, title: e.target.value })} />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="form-group">
              <label className="form-label">Target Value</label>
              <input type="number" className="form-input" placeholder="50000" value={form.targetValue}
                onChange={e => setForm({ ...form, targetValue: e.target.value })} />
            </div>
            <div className="form-group">
              <label className="form-label">Period</label>
              <select className="form-input form-select" value={form.period} onChange={e => setForm({ ...form, period: e.target.value })}>
                {PERIODS.map(p => <option key={p} value={p}>{p}</option>)}
              </select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="form-group">
              <label className="form-label">Start Date</label>
              <input type="date" className="form-input" value={form.startDate}
                onChange={e => setForm({ ...form, startDate: e.target.value })} />
            </div>
            <div className="form-group">
              <label className="form-label">End Date</label>
              <input type="date" className="form-input" value={form.endDate}
                onChange={e => setForm({ ...form, endDate: e.target.value })} />
            </div>
          </div>
        </div>
        <div className="flex gap-3 mt-6">
          <button className="btn btn-secondary flex-1" onClick={onClose}>Cancel</button>
          <button className="btn btn-primary flex-1" onClick={() => onSave({
            ...form,
            targetValue: parseFloat(form.targetValue),
            startDate: new Date(form.startDate).toISOString(),
            endDate: new Date(form.endDate).toISOString(),
          })}>
            Create Goal
          </button>
        </div>
      </div>
    </div>
  );
};

export const Goals: React.FC = () => {
  const [showModal, setShowModal] = useState(false);
  const queryClient = useQueryClient();

  const { data: goals = [], isLoading } = useQuery({
    queryKey: ['goals'],
    queryFn: () => api.get('/goals').then(r => r.data.data || []),
  });

  const createMutation = useMutation({
    mutationFn: (data: any) => api.post('/goals', data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['goals'] });
      setShowModal(false);
      toast.success('Goal created!');
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => api.delete(`/goals/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['goals'] });
      toast.success('Goal removed');
    },
  });

  const active = goals.filter((g: any) => g.status === 'ACTIVE');
  const completed = goals.filter((g: any) => g.status === 'COMPLETED');
  const failed = goals.filter((g: any) => g.status === 'FAILED');

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-semibold" style={{ color: 'var(--text-primary)' }}>
            Goals & Challenges
          </h2>
          <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>
            Set targets and track your trading progress
          </p>
        </div>
        <button onClick={() => setShowModal(true)} className="btn btn-primary">
          <Plus size={16} /> New Goal
        </button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-3 gap-4">
        {[
          { label: 'Active', value: active.length, color: 'var(--accent)', Icon: TrendingUp },
          { label: 'Completed', value: completed.length, color: 'var(--profit)', Icon: Award },
          { label: 'Failed', value: failed.length, color: 'var(--loss)', Icon: XCircle },
        ].map(({ label, value, color, Icon }) => (
          <div key={label} className="kpi-card text-center">
            <Icon size={20} style={{ color, margin: '0 auto 8px' }} />
            <div className="text-2xl font-bold num" style={{ color }}>{value}</div>
            <div className="text-xs" style={{ color: 'var(--text-muted)' }}>{label} Goals</div>
          </div>
        ))}
      </div>

      {/* Active Goals */}
      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {[1,2,3].map(i => <div key={i} className="skeleton" style={{ height: 160 }} />)}
        </div>
      ) : active.length > 0 ? (
        <div>
          <h3 className="font-medium mb-3" style={{ color: 'var(--text-secondary)' }}>Active Goals</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {active.map((g: any) => (
              <GoalCard key={g.id} goal={g} onDelete={id => deleteMutation.mutate(id)} />
            ))}
          </div>
        </div>
      ) : (
        <div className="card p-12 text-center">
          <Target size={40} style={{ color: 'var(--text-muted)', margin: '0 auto 12px', opacity: 0.4 }} />
          <h3 className="font-semibold mb-2" style={{ color: 'var(--text-primary)' }}>No Goals Yet</h3>
          <p className="text-sm mb-4" style={{ color: 'var(--text-secondary)' }}>
            Set trading goals to stay disciplined and motivated
          </p>
          <button onClick={() => setShowModal(true)} className="btn btn-primary">
            <Plus size={16} /> Set Your First Goal
          </button>
        </div>
      )}

      {/* Completed */}
      {completed.length > 0 && (
        <div>
          <h3 className="font-medium mb-3" style={{ color: 'var(--text-secondary)' }}>Completed Goals 🎉</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {completed.map((g: any) => (
              <GoalCard key={g.id} goal={g} onDelete={id => deleteMutation.mutate(id)} />
            ))}
          </div>
        </div>
      )}

      {showModal && (
        <NewGoalModal onClose={() => setShowModal(false)} onSave={d => createMutation.mutate(d)} />
      )}
    </div>
  );
};

export default Goals;
