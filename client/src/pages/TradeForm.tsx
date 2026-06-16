import { useEffect, useMemo, useState } from 'react';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useNavigate, useParams } from 'react-router-dom';
import { useMutation, useQuery } from '@tanstack/react-query';
import { tradesApi } from '@/lib/api';
import { formatCurrency, MARKETS, EMOTIONS, getEmotionEmoji, getMarketColor } from '@/lib/utils';
import { toast } from 'react-hot-toast';
import {
  Save,
  ArrowLeft,
  TrendingUp,
  TrendingDown,
  Target,
  ShieldAlert,
  Brain,
  StickyNote,
  Hash,
  Loader2,
  ChevronRight,
  AlertCircle,
  DollarSign,
  BarChart2,
  Zap,
} from 'lucide-react';

// ─── Zod Schema ──────────────────────────────────────────────────────────────
const tradeSchema = z.object({
  symbol: z.string().min(1, 'Symbol is required').max(20).toUpperCase(),
  market: z.enum(['STOCKS', 'OPTIONS', 'FUTURES', 'FOREX', 'CRYPTO', 'COMMODITIES', 'INDICES']),
  direction: z.enum(['LONG', 'SHORT']),
  entryDate: z.string().min(1, 'Entry date is required'),
  exitDate: z.string().optional(),
  entryPrice: z.coerce.number().positive('Entry price must be positive'),
  exitPrice: z.coerce.number().positive().optional().or(z.literal('')),
  quantity: z.coerce.number().positive('Quantity must be positive'),
  positionSize: z.coerce.number().optional().or(z.literal('')),
  stopLoss: z.coerce.number().optional().or(z.literal('')),
  target: z.coerce.number().optional().or(z.literal('')),
  riskAmount: z.coerce.number().min(0).optional().or(z.literal('')),
  charges: z.coerce.number().min(0).optional().or(z.literal('')),
  strategy: z.string().optional(),
  setupType: z.string().optional(),
  emotionBefore: z.string().optional(),
  emotionAfter: z.string().optional(),
  confidenceLevel: z.coerce.number().min(1).max(10).optional(),
  notes: z.string().optional(),
  lessonsLearned: z.string().optional(),
  ruleViolations: z.array(z.string()).optional(),
  tags: z.string().optional(),
});

type TradeFormData = z.infer<typeof tradeSchema>;

// ─── Constants ────────────────────────────────────────────────────────────────
const RULE_VIOLATION_OPTIONS = [
  'No Stop Loss',
  'Overtraded',
  'FOMO Entry',
  'Revenge Trade',
  'Ignored Signal',
  'Early Exit',
  'Late Entry',
  'Position Too Large',
  'No Trading Plan',
  'Emotional Trade',
];

const STRATEGIES = [
  'Breakout',
  'Momentum',
  'Mean Reversion',
  'Trend Following',
  'Scalping',
  'Swing Trade',
  'Price Action',
  'Support/Resistance',
  'News Catalyst',
  'Gap & Go',
];

// ─── Utility: Section Header ──────────────────────────────────────────────────
interface SectionProps {
  icon: React.ReactNode;
  title: string;
  subtitle?: string;
  accentColor?: string;
  children: React.ReactNode;
}

const FormSection = ({ icon, title, subtitle, accentColor = 'var(--accent)', children }: SectionProps) => (
  <div
    className="card"
    style={{ padding: '28px', marginBottom: '20px', position: 'relative', overflow: 'hidden' }}
  >
    <div
      style={{
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        height: '2px',
        background: `linear-gradient(90deg, ${accentColor}, transparent)`,
      }}
    />
    <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '24px' }}>
      <div
        style={{
          width: '38px',
          height: '38px',
          borderRadius: '10px',
          background: `rgba(0,0,0,0.3)`,
          border: `1px solid ${accentColor}33`,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          color: accentColor,
          flexShrink: 0,
        }}
      >
        {icon}
      </div>
      <div>
        <h3 style={{ fontSize: '15px', fontWeight: 600, color: 'var(--text-primary)', lineHeight: 1.2 }}>
          {title}
        </h3>
        {subtitle && (
          <p style={{ fontSize: '12px', color: 'var(--text-muted)', marginTop: '2px' }}>{subtitle}</p>
        )}
      </div>
    </div>
    {children}
  </div>
);

// ─── Field Wrapper ────────────────────────────────────────────────────────────
interface FieldProps {
  label: string;
  error?: string;
  required?: boolean;
  children: React.ReactNode;
  hint?: string;
}

const Field = ({ label, error, required, children, hint }: FieldProps) => (
  <div className="form-group">
    <label className="form-label" style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
      {label}
      {required && <span style={{ color: 'var(--loss)', fontSize: '12px' }}>*</span>}
      {hint && (
        <span
          style={{
            marginLeft: 'auto',
            fontSize: '11px',
            color: 'var(--text-muted)',
            fontWeight: 400,
          }}
        >
          {hint}
        </span>
      )}
    </label>
    {children}
    {error && (
      <span className="form-error" style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
        <AlertCircle size={11} />
        {error}
      </span>
    )}
  </div>
);

// ─── Metrics Preview Card ─────────────────────────────────────────────────────
interface MetricItemProps {
  label: string;
  value: string;
  subValue?: string;
  colorClass?: string;
  icon?: React.ReactNode;
}

const MetricItem = ({ label, value, subValue, colorClass, icon }: MetricItemProps) => (
  <div
    style={{
      padding: '16px',
      background: 'var(--bg-surface)',
      borderRadius: '10px',
      border: '1px solid var(--border)',
    }}
  >
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
      <span style={{ fontSize: '11px', color: 'var(--text-muted)', fontWeight: 500, textTransform: 'uppercase', letterSpacing: '0.5px' }}>
        {label}
      </span>
      {icon}
    </div>
    <div
      className={`num ${colorClass || ''}`}
      style={{ fontSize: '20px', fontWeight: 600, marginTop: '8px', lineHeight: 1 }}
    >
      {value}
    </div>
    {subValue && (
      <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginTop: '4px' }}>{subValue}</div>
    )}
  </div>
);

// ─── Main Component ───────────────────────────────────────────────────────────
export default function TradeForm() {
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();
  const isEdit = Boolean(id);
  const [selectedViolations, setSelectedViolations] = useState<string[]>([]);

  const {
    register,
    handleSubmit,
    control,
    watch,
    setValue,
    reset,
    formState: { errors, isDirty },
  } = useForm<TradeFormData>({
    resolver: zodResolver(tradeSchema),
    defaultValues: {
      direction: 'LONG',
      market: 'STOCKS',
      confidenceLevel: 7,
      ruleViolations: [],
    },
  });

  // ─── Load existing trade if editing ─────────────────────────────────────
  const { data: existingTrade, isLoading: loadingTrade } = useQuery({
    queryKey: ['trade', id],
    queryFn: async () => {
      const res = await tradesApi.getOne(id!);
      return res.data?.data ?? res.data;
    },
    enabled: isEdit,
  });

  useEffect(() => {
    if (existingTrade) {
      const t = existingTrade;
      reset({
        symbol: t.symbol || '',
        market: t.market || 'STOCKS',
        direction: t.direction || 'LONG',
        entryDate: t.entryDate ? t.entryDate.slice(0, 16) : '',
        exitDate: t.exitDate ? t.exitDate.slice(0, 16) : '',
        entryPrice: t.entryPrice || '',
        exitPrice: t.exitPrice || '',
        quantity: t.quantity || '',
        positionSize: t.positionSize || '',
        stopLoss: t.stopLoss || '',
        target: t.target || '',
        riskAmount: t.riskAmount || '',
        charges: t.charges || '',
        strategy: t.strategy || '',
        setupType: t.setupType || '',
        emotionBefore: t.emotionBefore || '',
        emotionAfter: t.emotionAfter || '',
        confidenceLevel: t.confidenceLevel || 7,
        notes: t.notes || '',
        lessonsLearned: t.lessonsLearned || '',
        ruleViolations: t.ruleViolations || [],
        tags: Array.isArray(t.tags) ? t.tags.join(', ') : t.tags || '',
      });
      setSelectedViolations(t.ruleViolations || []);
    }
  }, [existingTrade, reset]);

  // ─── Live Watch values ────────────────────────────────────────────────────
  const watchedValues = watch();
  const {
    entryPrice,
    exitPrice,
    quantity,
    direction,
    stopLoss,
    target,
    charges,
    positionSize,
    confidenceLevel,
  } = watchedValues;

  // ─── Auto-calc Position Size ──────────────────────────────────────────────
  useEffect(() => {
    const ep = Number(entryPrice);
    const qty = Number(quantity);
    if (ep > 0 && qty > 0) {
      setValue('positionSize', ep * qty, { shouldDirty: false });
    }
  }, [entryPrice, quantity, setValue]);

  // ─── Calculated Metrics ───────────────────────────────────────────────────
  const metrics = useMemo(() => {
    const ep = Number(entryPrice) || 0;
    const xp = Number(exitPrice) || 0;
    const qty = Number(quantity) || 0;
    const fee = Number(charges) || 0;
    const sl = Number(stopLoss) || 0;
    const tgt = Number(target) || 0;

    const priceDiff = direction === 'LONG' ? xp - ep : ep - xp;
    const grossPnL = xp > 0 ? priceDiff * qty : null;
    const netPnL = grossPnL !== null ? grossPnL - fee : null;

    const risk = sl > 0 && ep > 0 ? Math.abs(ep - sl) * qty : null;
    const reward = tgt > 0 && ep > 0 ? Math.abs(tgt - ep) * qty : null;
    const rrRatio = risk && reward ? reward / risk : null;

    const isWin = netPnL !== null ? netPnL > 0 : null;
    const pnlPercent = ep > 0 && qty > 0 ? ((priceDiff / ep) * 100) : null;

    return { grossPnL, netPnL, rrRatio, isWin, pnlPercent, risk, reward };
  }, [entryPrice, exitPrice, quantity, direction, charges, stopLoss, target]);

  // ─── Mutations ────────────────────────────────────────────────────────────
  const createMutation = useMutation({
    mutationFn: (data: any) => tradesApi.create(data),
    onSuccess: () => {
      toast.success('Trade logged successfully!');
      navigate('/journal');
    },
    onError: (err: any) => {
      toast.error(err?.response?.data?.message || 'Failed to create trade');
    },
  });

  const updateMutation = useMutation({
    mutationFn: (data: any) => tradesApi.update(id!, data),
    onSuccess: () => {
      toast.success('Trade updated successfully!');
      navigate('/journal');
    },
    onError: (err: any) => {
      toast.error(err?.response?.data?.message || 'Failed to update trade');
    },
  });

  const isSubmitting = createMutation.isPending || updateMutation.isPending;

  // ─── Submit Handler ───────────────────────────────────────────────────────
  const onSubmit = (data: TradeFormData) => {
    const payload = {
      ...data,
      symbol: data.symbol.toUpperCase(),
      exitPrice: data.exitPrice === '' ? undefined : Number(data.exitPrice),
      positionSize: data.positionSize === '' ? undefined : Number(data.positionSize),
      stopLoss: data.stopLoss === '' ? undefined : Number(data.stopLoss),
      target: data.target === '' ? undefined : Number(data.target),
      riskAmount: data.riskAmount === '' ? undefined : Number(data.riskAmount),
      charges: data.charges === '' ? undefined : Number(data.charges),
      ruleViolations: selectedViolations,
      tags: data.tags
        ? data.tags
            .split(',')
            .map((t) => t.trim())
            .filter(Boolean)
        : [],
    };

    if (isEdit) {
      updateMutation.mutate(payload);
    } else {
      createMutation.mutate(payload);
    }
  };

  // ─── Violation Toggle ─────────────────────────────────────────────────────
  const toggleViolation = (v: string) => {
    setSelectedViolations((prev) =>
      prev.includes(v) ? prev.filter((x) => x !== v) : [...prev, v]
    );
  };

  // ─── Loading State ────────────────────────────────────────────────────────
  if (isEdit && loadingTrade) {
    return (
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          minHeight: '60vh',
          gap: '12px',
          color: 'var(--text-secondary)',
        }}
      >
        <Loader2 size={20} style={{ animation: 'spin 1s linear infinite' }} />
        <span>Loading trade data…</span>
      </div>
    );
  }

  // ─── Render ───────────────────────────────────────────────────────────────
  return (
    <div className="page-container animate-fade-in" style={{ maxWidth: '1320px', paddingBottom: '60px' }}>
      {/* ── Page Header ── */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '28px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
          <button
            className="btn btn-ghost btn-icon"
            onClick={() => navigate('/journal')}
            title="Back to Journal"
          >
            <ArrowLeft size={18} />
          </button>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px' }}>
              <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>Journal</span>
              <ChevronRight size={12} color="var(--text-muted)" />
              <span style={{ fontSize: '12px', color: 'var(--accent)' }}>
                {isEdit ? 'Edit Trade' : 'New Trade'}
              </span>
            </div>
            <h1
              style={{
                fontSize: '24px',
                fontWeight: 700,
                background: 'var(--gradient-accent)',
                WebkitBackgroundClip: 'text',
                WebkitTextFillColor: 'transparent',
              }}
            >
              {isEdit ? 'Edit Trade' : 'Log New Trade'}
            </h1>
          </div>
        </div>

        <div style={{ display: 'flex', gap: '10px' }}>
          <button
            className="btn btn-secondary"
            onClick={() => navigate('/journal')}
            disabled={isSubmitting}
          >
            Cancel
          </button>
          <button
            className="btn btn-primary"
            onClick={handleSubmit(onSubmit)}
            disabled={isSubmitting}
            style={{ minWidth: '140px' }}
          >
            {isSubmitting ? (
              <Loader2 size={16} style={{ animation: 'spin 1s linear infinite' }} />
            ) : (
              <Save size={16} />
            )}
            {isSubmitting ? 'Saving…' : isEdit ? 'Update Trade' : 'Save Trade'}
          </button>
        </div>
      </div>

      {/* ── Two Column Layout ── */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 340px', gap: '20px', alignItems: 'start' }}>
        {/* ── LEFT COLUMN: Form ── */}
        <div>
          <form onSubmit={handleSubmit(onSubmit)} noValidate>
            {/* ═══ Section 1: Trade Details ═══ */}
            <FormSection
              icon={<BarChart2 size={18} />}
              title="Trade Details"
              subtitle="Core entry and exit information"
              accentColor="var(--accent)"
            >
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                {/* Symbol */}
                <Field label="Symbol" required error={errors.symbol?.message}>
                  <input
                    {...register('symbol')}
                    className="form-input num"
                    placeholder="e.g. RELIANCE"
                    style={{
                      textTransform: 'uppercase',
                      letterSpacing: '1px',
                      fontWeight: 600,
                      fontSize: '15px',
                    }}
                    onInput={(e) => {
                      (e.target as HTMLInputElement).value = (
                        e.target as HTMLInputElement
                      ).value.toUpperCase();
                    }}
                  />
                </Field>

                {/* Market */}
                <Field label="Market" required error={errors.market?.message}>
                  <Controller
                    name="market"
                    control={control}
                    render={({ field }) => (
                      <select
                        {...field}
                        className="form-input form-select"
                        style={{ color: getMarketColor(field.value) }}
                      >
                        {MARKETS.map((m) => (
                          <option key={m} value={m} style={{ color: getMarketColor(m) }}>
                            {m}
                          </option>
                        ))}
                      </select>
                    )}
                  />
                </Field>
              </div>

              {/* Direction Toggle */}
              <div className="form-group" style={{ marginTop: '4px' }}>
                <label className="form-label">Direction *</label>
                <Controller
                  name="direction"
                  control={control}
                  render={({ field }) => (
                    <div
                      style={{
                        display: 'grid',
                        gridTemplateColumns: '1fr 1fr',
                        gap: '8px',
                      }}
                    >
                      {(['LONG', 'SHORT'] as const).map((dir) => {
                        const isActive = field.value === dir;
                        const isLong = dir === 'LONG';
                        return (
                          <button
                            key={dir}
                            type="button"
                            onClick={() => field.onChange(dir)}
                            style={{
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              gap: '10px',
                              padding: '14px',
                              borderRadius: '10px',
                              border: `2px solid ${
                                isActive
                                  ? isLong
                                    ? 'var(--profit)'
                                    : 'var(--loss)'
                                  : 'var(--border)'
                              }`,
                              background: isActive
                                ? isLong
                                  ? 'var(--profit-dim)'
                                  : 'var(--loss-dim)'
                                : 'var(--bg-surface)',
                              color: isActive
                                ? isLong
                                  ? 'var(--profit)'
                                  : 'var(--loss)'
                                : 'var(--text-secondary)',
                              cursor: 'pointer',
                              fontWeight: 700,
                              fontSize: '14px',
                              transition: 'all 0.2s ease',
                              fontFamily: 'var(--font-sans)',
                            }}
                          >
                            {isLong ? <TrendingUp size={18} /> : <TrendingDown size={18} />}
                            {dir}
                          </button>
                        );
                      })}
                    </div>
                  )}
                />
              </div>

              {/* Entry / Exit Dates */}
              <div
                style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', marginTop: '4px' }}
              >
                <Field label="Entry Date & Time" required error={errors.entryDate?.message}>
                  <input
                    {...register('entryDate')}
                    type="datetime-local"
                    className="form-input"
                    style={{ colorScheme: 'dark' }}
                  />
                </Field>
                <Field label="Exit Date & Time" hint="Optional">
                  <input
                    {...register('exitDate')}
                    type="datetime-local"
                    className="form-input"
                    style={{ colorScheme: 'dark' }}
                  />
                </Field>
              </div>

              {/* Entry / Exit Prices */}
              <div
                style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', marginTop: '4px' }}
              >
                <Field label="Entry Price" required error={errors.entryPrice?.message}>
                  <input
                    {...register('entryPrice')}
                    type="number"
                    step="0.01"
                    className="form-input num"
                    placeholder="0.00"
                  />
                </Field>
                <Field label="Exit Price" hint="Optional — triggers P&L calc">
                  <input
                    {...register('exitPrice')}
                    type="number"
                    step="0.01"
                    className="form-input num"
                    placeholder="0.00"
                    style={{
                      borderColor:
                        exitPrice && Number(exitPrice) > 0
                          ? 'var(--accent)'
                          : undefined,
                    }}
                  />
                </Field>
              </div>

              {/* Quantity / Position Size */}
              <div
                style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', marginTop: '4px' }}
              >
                <Field label="Quantity / Lots" required error={errors.quantity?.message}>
                  <input
                    {...register('quantity')}
                    type="number"
                    step="1"
                    className="form-input num"
                    placeholder="0"
                  />
                </Field>
                <Field label="Position Size" hint="Auto-calculated">
                  <div style={{ position: 'relative' }}>
                    <input
                      {...register('positionSize')}
                      type="number"
                      step="0.01"
                      className="form-input num"
                      placeholder="0.00"
                      style={{
                        background: 'var(--bg-muted)',
                        color: 'var(--accent)',
                        fontWeight: 600,
                      }}
                    />
                    <div
                      style={{
                        position: 'absolute',
                        right: '12px',
                        top: '50%',
                        transform: 'translateY(-50%)',
                        fontSize: '10px',
                        color: 'var(--text-muted)',
                        pointerEvents: 'none',
                      }}
                    >
                      AUTO
                    </div>
                  </div>
                </Field>
              </div>
            </FormSection>

            {/* ═══ Section 2: Risk Management ═══ */}
            <FormSection
              icon={<ShieldAlert size={18} />}
              title="Risk Management"
              subtitle="Stop loss, targets, and fees"
              accentColor="var(--warning)"
            >
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                <Field label="Stop Loss" hint="Optional">
                  <div style={{ position: 'relative' }}>
                    <input
                      {...register('stopLoss')}
                      type="number"
                      step="0.01"
                      className="form-input num"
                      placeholder="0.00"
                      style={{ paddingLeft: '32px' }}
                    />
                    <span
                      style={{
                        position: 'absolute',
                        left: '12px',
                        top: '50%',
                        transform: 'translateY(-50%)',
                        color: 'var(--loss)',
                        fontSize: '12px',
                        pointerEvents: 'none',
                      }}
                    >
                      ↓
                    </span>
                  </div>
                </Field>
                <Field label="Target / Take Profit" hint="Optional">
                  <div style={{ position: 'relative' }}>
                    <input
                      {...register('target')}
                      type="number"
                      step="0.01"
                      className="form-input num"
                      placeholder="0.00"
                      style={{ paddingLeft: '32px' }}
                    />
                    <span
                      style={{
                        position: 'absolute',
                        left: '12px',
                        top: '50%',
                        transform: 'translateY(-50%)',
                        color: 'var(--profit)',
                        fontSize: '12px',
                        pointerEvents: 'none',
                      }}
                    >
                      ↑
                    </span>
                  </div>
                </Field>
                <Field label="Risk Amount (₹)" hint="Optional">
                  <input
                    {...register('riskAmount')}
                    type="number"
                    step="0.01"
                    className="form-input num"
                    placeholder="0.00"
                  />
                </Field>
                <Field label="Charges / Fees (₹)" hint="Brokerage + STT">
                  <input
                    {...register('charges')}
                    type="number"
                    step="0.01"
                    className="form-input num"
                    placeholder="0.00"
                  />
                </Field>
              </div>

              {/* R:R Visual indicator */}
              {metrics.rrRatio !== null && (
                <div
                  style={{
                    marginTop: '16px',
                    padding: '14px 16px',
                    background: 'var(--bg-surface)',
                    borderRadius: '10px',
                    border: '1px solid var(--border)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <Target size={14} color="var(--warning)" />
                    <span style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>
                      Risk:Reward Ratio
                    </span>
                  </div>
                  <span
                    className="num"
                    style={{
                      fontWeight: 700,
                      fontSize: '16px',
                      color:
                        metrics.rrRatio >= 2
                          ? 'var(--profit)'
                          : metrics.rrRatio >= 1
                          ? 'var(--warning)'
                          : 'var(--loss)',
                    }}
                  >
                    1 : {metrics.rrRatio.toFixed(2)}
                  </span>
                </div>
              )}
            </FormSection>

            {/* ═══ Section 3: Strategy & Setup ═══ */}
            <FormSection
              icon={<Zap size={18} />}
              title="Strategy & Setup"
              subtitle="Trading strategy and setup type"
              accentColor="var(--info)"
            >
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                <Field label="Strategy">
                  <select {...register('strategy')} className="form-input form-select">
                    <option value="">Select strategy…</option>
                    {STRATEGIES.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </Field>
                <Field label="Setup Type">
                  <input
                    {...register('setupType')}
                    className="form-input"
                    placeholder="e.g. Bull Flag, VWAP Reclaim"
                  />
                </Field>
              </div>

              {/* Tags */}
              <div style={{ marginTop: '4px' }}>
                <Field label="Tags" hint="Comma-separated">
                  <div style={{ position: 'relative' }}>
                    <Hash
                      size={14}
                      style={{
                        position: 'absolute',
                        left: '12px',
                        top: '50%',
                        transform: 'translateY(-50%)',
                        color: 'var(--text-muted)',
                        pointerEvents: 'none',
                      }}
                    />
                    <input
                      {...register('tags')}
                      className="form-input"
                      placeholder="nifty50, earnings, options"
                      style={{ paddingLeft: '34px' }}
                    />
                  </div>
                </Field>
              </div>
            </FormSection>

            {/* ═══ Section 4: Psychology ═══ */}
            <FormSection
              icon={<Brain size={18} />}
              title="Psychology"
              subtitle="Track your emotional state and discipline"
              accentColor="#e040fb"
            >
              {/* Emotion Before/After */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                <Field label="Emotion Before Trade">
                  <select {...register('emotionBefore')} className="form-input form-select">
                    <option value="">Select emotion…</option>
                    {EMOTIONS.map((e) => (
                      <option key={e} value={e}>
                        {getEmotionEmoji(e)} {e}
                      </option>
                    ))}
                  </select>
                </Field>
                <Field label="Emotion After Trade">
                  <select {...register('emotionAfter')} className="form-input form-select">
                    <option value="">Select emotion…</option>
                    {EMOTIONS.map((e) => (
                      <option key={e} value={e}>
                        {getEmotionEmoji(e)} {e}
                      </option>
                    ))}
                  </select>
                </Field>
              </div>

              {/* Confidence Slider */}
              <div className="form-group" style={{ marginTop: '4px' }}>
                <label className="form-label" style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span>Confidence Level</span>
                  <span
                    className="num"
                    style={{
                      color:
                        Number(confidenceLevel) >= 7
                          ? 'var(--profit)'
                          : Number(confidenceLevel) >= 4
                          ? 'var(--warning)'
                          : 'var(--loss)',
                      fontWeight: 700,
                      fontSize: '16px',
                    }}
                  >
                    {confidenceLevel}/10
                  </span>
                </label>
                <input
                  {...register('confidenceLevel')}
                  type="range"
                  min={1}
                  max={10}
                  step={1}
                  style={{
                    width: '100%',
                    height: '6px',
                    borderRadius: '99px',
                    outline: 'none',
                    cursor: 'pointer',
                    accentColor:
                      Number(confidenceLevel) >= 7
                        ? 'var(--profit)'
                        : Number(confidenceLevel) >= 4
                        ? 'var(--warning)'
                        : 'var(--loss)',
                  }}
                />
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>1 — Low</span>
                  <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>10 — High</span>
                </div>
              </div>

              {/* Rule Violations */}
              <div className="form-group" style={{ marginTop: '4px' }}>
                <label className="form-label">Rule Violations</label>
                <div
                  style={{
                    display: 'flex',
                    flexWrap: 'wrap',
                    gap: '8px',
                    padding: '12px',
                    background: 'var(--bg-surface)',
                    borderRadius: '10px',
                    border: '1px solid var(--border)',
                  }}
                >
                  {RULE_VIOLATION_OPTIONS.map((v) => {
                    const isSelected = selectedViolations.includes(v);
                    return (
                      <button
                        key={v}
                        type="button"
                        onClick={() => toggleViolation(v)}
                        style={{
                          padding: '5px 12px',
                          borderRadius: '99px',
                          fontSize: '12px',
                          fontWeight: 500,
                          cursor: 'pointer',
                          border: `1px solid ${isSelected ? 'rgba(255,82,82,0.4)' : 'var(--border)'}`,
                          background: isSelected ? 'var(--loss-dim)' : 'var(--bg-hover)',
                          color: isSelected ? 'var(--loss)' : 'var(--text-secondary)',
                          transition: 'all 0.15s',
                          fontFamily: 'var(--font-sans)',
                        }}
                      >
                        {isSelected && '✕ '}
                        {v}
                      </button>
                    );
                  })}
                </div>
                {selectedViolations.length > 0 && (
                  <span style={{ fontSize: '12px', color: 'var(--loss)' }}>
                    {selectedViolations.length} violation{selectedViolations.length !== 1 ? 's' : ''} selected
                  </span>
                )}
              </div>
            </FormSection>

            {/* ═══ Section 5: Notes ═══ */}
            <FormSection
              icon={<StickyNote size={18} />}
              title="Notes & Lessons"
              subtitle="Document your trade reasoning and learnings"
              accentColor="var(--accent)"
            >
              <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                <Field label="Trade Notes">
                  <textarea
                    {...register('notes')}
                    className="form-input"
                    placeholder="Describe your trade rationale, market context, and execution…"
                    rows={4}
                    style={{ resize: 'vertical', lineHeight: 1.7 }}
                  />
                </Field>
                <Field label="Lessons Learned">
                  <textarea
                    {...register('lessonsLearned')}
                    className="form-input"
                    placeholder="What did you learn? What would you do differently next time?"
                    rows={3}
                    style={{ resize: 'vertical', lineHeight: 1.7 }}
                  />
                </Field>
              </div>
            </FormSection>

            {/* Submit Button (bottom of form) */}
            <div style={{ display: 'flex', gap: '10px', justifyContent: 'flex-end', marginTop: '8px' }}>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => navigate('/journal')}
              >
                Cancel
              </button>
              <button
                type="submit"
                className="btn btn-primary btn-lg"
                disabled={isSubmitting}
                style={{ minWidth: '160px' }}
              >
                {isSubmitting ? (
                  <Loader2 size={18} style={{ animation: 'spin 1s linear infinite' }} />
                ) : (
                  <Save size={18} />
                )}
                {isSubmitting ? 'Saving…' : isEdit ? 'Update Trade' : 'Save Trade'}
              </button>
            </div>
          </form>
        </div>

        {/* ── RIGHT COLUMN: Live Preview Panel ── */}
        <div style={{ position: 'sticky', top: '24px' }}>
          {/* Live Metrics Card */}
          <div
            className="card"
            style={{
              padding: '24px',
              marginBottom: '16px',
              position: 'relative',
              overflow: 'hidden',
            }}
          >
            {/* Gradient top bar */}
            <div
              style={{
                position: 'absolute',
                top: 0,
                left: 0,
                right: 0,
                height: '2px',
                background:
                  metrics.netPnL === null
                    ? 'var(--gradient-accent)'
                    : metrics.netPnL >= 0
                    ? 'var(--gradient-profit)'
                    : 'var(--gradient-loss)',
              }}
            />

            <div
              style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '20px' }}
            >
              <div
                style={{
                  width: '8px',
                  height: '8px',
                  borderRadius: '50%',
                  background: 'var(--accent)',
                  animation: 'pulse-glow 2s infinite',
                }}
              />
              <span style={{ fontSize: '12px', fontWeight: 600, color: 'var(--text-secondary)', letterSpacing: '0.5px', textTransform: 'uppercase' }}>
                Live Preview
              </span>
            </div>

            {/* Symbol Header */}
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                marginBottom: '20px',
                paddingBottom: '16px',
                borderBottom: '1px solid var(--border)',
              }}
            >
              <div>
                <div
                  className="num"
                  style={{ fontSize: '22px', fontWeight: 700, color: 'var(--text-primary)', letterSpacing: '1px' }}
                >
                  {watchedValues.symbol || '—'}
                </div>
                <div style={{ display: 'flex', gap: '6px', marginTop: '6px' }}>
                  {watchedValues.market && (
                    <span
                      className="badge"
                      style={{
                        background: `${getMarketColor(watchedValues.market)}22`,
                        color: getMarketColor(watchedValues.market),
                        border: `1px solid ${getMarketColor(watchedValues.market)}44`,
                      }}
                    >
                      {watchedValues.market}
                    </span>
                  )}
                  <span
                    className={`badge ${direction === 'LONG' ? 'badge-profit' : 'badge-loss'}`}
                  >
                    {direction === 'LONG' ? (
                      <TrendingUp size={10} />
                    ) : (
                      <TrendingDown size={10} />
                    )}
                    {direction}
                  </span>
                </div>
              </div>

              {/* Win / Loss indicator */}
              {metrics.isWin !== null && (
                <div
                  style={{
                    width: '48px',
                    height: '48px',
                    borderRadius: '12px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    background: metrics.isWin ? 'var(--profit-dim)' : 'var(--loss-dim)',
                    border: `2px solid ${metrics.isWin ? 'var(--profit)' : 'var(--loss)'}`,
                  }}
                >
                  {metrics.isWin ? (
                    <TrendingUp size={22} color="var(--profit)" />
                  ) : (
                    <TrendingDown size={22} color="var(--loss)" />
                  )}
                </div>
              )}
            </div>

            {/* Metrics Grid */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              <MetricItem
                label="Gross P&L"
                value={
                  metrics.grossPnL !== null
                    ? `${metrics.grossPnL >= 0 ? '+' : ''}${formatCurrency(metrics.grossPnL)}`
                    : '—'
                }
                colorClass={
                  metrics.grossPnL === null
                    ? ''
                    : metrics.grossPnL >= 0
                    ? 'profit'
                    : 'loss'
                }
                subValue={
                  metrics.pnlPercent !== null
                    ? `${metrics.pnlPercent >= 0 ? '+' : ''}${metrics.pnlPercent.toFixed(2)}%`
                    : undefined
                }
                icon={<DollarSign size={12} color="var(--text-muted)" />}
              />

              <MetricItem
                label="Net P&L (after fees)"
                value={
                  metrics.netPnL !== null
                    ? `${metrics.netPnL >= 0 ? '+' : ''}${formatCurrency(metrics.netPnL)}`
                    : '—'
                }
                colorClass={
                  metrics.netPnL === null
                    ? ''
                    : metrics.netPnL >= 0
                    ? 'profit'
                    : 'loss'
                }
                subValue={
                  Number(charges) > 0
                    ? `Fees: ${formatCurrency(Number(charges))}`
                    : undefined
                }
                icon={<DollarSign size={12} color="var(--text-muted)" />}
              />

              <MetricItem
                label="Risk : Reward"
                value={metrics.rrRatio !== null ? `1 : ${metrics.rrRatio.toFixed(2)}` : '—'}
                colorClass=""
                subValue={
                  metrics.risk !== null && metrics.reward !== null
                    ? `Risk ${formatCurrency(metrics.risk)} / Reward ${formatCurrency(metrics.reward)}`
                    : undefined
                }
                icon={<Target size={12} color="var(--text-muted)" />}
              />

              {/* Position Size */}
              {Number(positionSize) > 0 && (
                <MetricItem
                  label="Position Size"
                  value={formatCurrency(Number(positionSize))}
                  subValue={
                    Number(quantity) > 0 && Number(entryPrice) > 0
                      ? `${Number(quantity)} × ${formatCurrency(Number(entryPrice))}`
                      : undefined
                  }
                />
              )}
            </div>

            {/* Empty state */}
            {metrics.grossPnL === null && (
              <div
                style={{
                  textAlign: 'center',
                  padding: '12px 0 4px',
                  color: 'var(--text-muted)',
                  fontSize: '12px',
                }}
              >
                Fill in Exit Price to see P&L calculations
              </div>
            )}
          </div>

          {/* Confidence & Emotion Quick View */}
          <div className="card" style={{ padding: '20px' }}>
            <div style={{ fontSize: '11px', fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: '14px' }}>
              Psychology Snapshot
            </div>

            {/* Confidence Bar */}
            <div style={{ marginBottom: '16px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '6px' }}>
                <span style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>Confidence</span>
                <span
                  className="num"
                  style={{
                    fontSize: '13px',
                    fontWeight: 700,
                    color:
                      Number(confidenceLevel) >= 7
                        ? 'var(--profit)'
                        : Number(confidenceLevel) >= 4
                        ? 'var(--warning)'
                        : 'var(--loss)',
                  }}
                >
                  {confidenceLevel}/10
                </span>
              </div>
              <div className="progress-bar">
                <div
                  className="progress-fill"
                  style={{
                    width: `${(Number(confidenceLevel) / 10) * 100}%`,
                    background:
                      Number(confidenceLevel) >= 7
                        ? 'var(--gradient-profit)'
                        : Number(confidenceLevel) >= 4
                        ? 'linear-gradient(135deg, #ffb300, #ff9100)'
                        : 'var(--gradient-loss)',
                  }}
                />
              </div>
            </div>

            {/* Emotions */}
            {(watchedValues.emotionBefore || watchedValues.emotionAfter) && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                {watchedValues.emotionBefore && (
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                    <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>Before</span>
                    <span style={{ fontSize: '13px', fontWeight: 500, color: 'var(--text-primary)' }}>
                      {getEmotionEmoji(watchedValues.emotionBefore)} {watchedValues.emotionBefore}
                    </span>
                  </div>
                )}
                {watchedValues.emotionAfter && (
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                    <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>After</span>
                    <span style={{ fontSize: '13px', fontWeight: 500, color: 'var(--text-primary)' }}>
                      {getEmotionEmoji(watchedValues.emotionAfter)} {watchedValues.emotionAfter}
                    </span>
                  </div>
                )}
              </div>
            )}

            {/* Violations Count */}
            {selectedViolations.length > 0 && (
              <div
                style={{
                  marginTop: '14px',
                  padding: '10px 12px',
                  background: 'var(--loss-dim)',
                  borderRadius: '8px',
                  border: '1px solid rgba(255,82,82,0.2)',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                }}
              >
                <AlertCircle size={14} color="var(--loss)" />
                <span style={{ fontSize: '12px', color: 'var(--loss)', fontWeight: 500 }}>
                  {selectedViolations.length} Rule Violation{selectedViolations.length !== 1 ? 's' : ''}
                </span>
              </div>
            )}
          </div>

          {/* Keyboard shortcut hint */}
          <div
            style={{
              marginTop: '12px',
              textAlign: 'center',
              fontSize: '11px',
              color: 'var(--text-muted)',
            }}
          >
            Press{' '}
            <kbd
              style={{
                padding: '2px 6px',
                background: 'var(--bg-card)',
                border: '1px solid var(--border)',
                borderRadius: '4px',
                fontSize: '10px',
              }}
            >
              Ctrl + S
            </kbd>{' '}
            to save
          </div>
        </div>
      </div>

      {/* Keyboard shortcut handler */}
      <KeyboardSaveHandler onSave={handleSubmit(onSubmit)} disabled={isSubmitting} />

      {/* Inline spin keyframe */}
      <style>{`
        @keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
      `}</style>
    </div>
  );
}

// ─── Keyboard Save Handler ────────────────────────────────────────────────────
function KeyboardSaveHandler({
  onSave,
  disabled,
}: {
  onSave: () => void;
  disabled: boolean;
}) {
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 's') {
        e.preventDefault();
        if (!disabled) onSave();
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [onSave, disabled]);
  return null;
}
