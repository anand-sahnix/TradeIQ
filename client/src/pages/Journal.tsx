import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { tradesApi } from '@/lib/api';
import {
  formatCurrency,
  formatDate,
  getPnLClass,
  getPnLSign,
  getEmotionEmoji,
  getMarketColor,
  MARKETS,
  EMOTIONS,
} from '@/lib/utils';
import {
  Plus,
  Filter,
  Search,
  Download,
  Trash2,
  Eye,
  ChevronLeft,
  ChevronRight,
  ArrowUpDown,
  ArrowUp,
  ArrowDown,
  BookOpen,
  SlidersHorizontal,
  X,
  CheckSquare,
  Square,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useState, useMemo, useCallback } from 'react';

// ─── Types ────────────────────────────────────────────────────────────────────

interface Trade {
  id: string;
  symbol: string;
  market: string;
  direction: 'LONG' | 'SHORT';
  status: 'OPEN' | 'CLOSED' | 'CANCELLED';
  entryDate: string;
  exitDate?: string;
  entryPrice: number;
  exitPrice?: number;
  quantity: number;
  pnl?: number;
  riskRewardRatio?: number;
  strategy?: string;
  emotion?: string;
  notes?: string;
}

interface TradesResponse {
  data: {
    trades: Trade[];
    pagination: {
      page: number;
      limit: number;
      total: number;
      totalPages: number;
    };
  };
}

type SortField =
  | 'symbol'
  | 'market'
  | 'direction'
  | 'entryDate'
  | 'entryPrice'
  | 'exitPrice'
  | 'quantity'
  | 'pnl'
  | 'riskRewardRatio'
  | 'strategy'
  | 'emotion';

type SortDir = 'asc' | 'desc';

// ─── Filter State ─────────────────────────────────────────────────────────────

interface Filters {
  search: string;
  market: string;
  direction: string;
  status: string;
  strategy: string;
  dateFrom: string;
  dateTo: string;
}

const defaultFilters: Filters = {
  search: '',
  market: '',
  direction: '',
  status: '',
  strategy: '',
  dateFrom: '',
  dateTo: '',
};

// ─── Helpers ──────────────────────────────────────────────────────────────────

function exportToCSV(trades: Trade[]) {
  const headers = [
    'Symbol', 'Market', 'Direction', 'Status', 'Entry Date', 'Exit Date',
    'Entry Price', 'Exit Price', 'Quantity', 'PnL', 'R:R', 'Strategy', 'Emotion',
  ];
  const rows = trades.map(t => [
    t.symbol,
    t.market,
    t.direction,
    t.status,
    formatDate(t.entryDate),
    t.exitDate ? formatDate(t.exitDate) : '',
    t.entryPrice,
    t.exitPrice ?? '',
    t.quantity,
    t.pnl ?? '',
    t.riskRewardRatio ?? '',
    t.strategy ?? '',
    t.emotion ?? '',
  ]);

  const csv = [headers, ...rows].map(r => r.map(v => `"${v}"`).join(',')).join('\n');
  const blob = new Blob([csv], { type: 'text/csv' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `tradeiq-journal-${new Date().toISOString().split('T')[0]}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

// ─── Sub-components ───────────────────────────────────────────────────────────

const DirectionBadge = ({ direction }: { direction: 'LONG' | 'SHORT' }) => (
  <span
    className="badge"
    style={{
      background: direction === 'LONG' ? 'rgba(0,200,83,0.12)' : 'rgba(255,82,82,0.12)',
      color: direction === 'LONG' ? 'var(--profit)' : 'var(--loss)',
      border: `1px solid ${direction === 'LONG' ? 'rgba(0,200,83,0.25)' : 'rgba(255,82,82,0.25)'}`,
    }}
  >
    {direction === 'LONG' ? '▲' : '▼'} {direction}
  </span>
);

const MarketBadge = ({ market }: { market: string }) => {
  const color = getMarketColor(market);
  return (
    <span
      className="badge"
      style={{
        background: `${color}18`,
        color,
        border: `1px solid ${color}33`,
      }}
    >
      {market}
    </span>
  );
};

const StatusBadge = ({ status }: { status: Trade['status'] }) => {
  const map = {
    OPEN: { bg: 'rgba(68,138,255,0.12)', color: 'var(--info)', border: 'rgba(68,138,255,0.25)' },
    CLOSED: { bg: 'rgba(0,200,83,0.12)', color: 'var(--profit)', border: 'rgba(0,200,83,0.25)' },
    CANCELLED: { bg: 'rgba(255,179,0,0.12)', color: 'var(--warning)', border: 'rgba(255,179,0,0.25)' },
  };
  const s = map[status];
  return (
    <span className="badge" style={{ background: s.bg, color: s.color, border: `1px solid ${s.border}` }}>
      {status}
    </span>
  );
};

const SortIcon = ({ field, sortField, sortDir }: { field: SortField; sortField: SortField; sortDir: SortDir }) => {
  if (sortField !== field) return <ArrowUpDown size={12} style={{ opacity: 0.3, marginLeft: 4 }} />;
  return sortDir === 'asc'
    ? <ArrowUp size={12} style={{ color: 'var(--accent)', marginLeft: 4 }} />
    : <ArrowDown size={12} style={{ color: 'var(--accent)', marginLeft: 4 }} />;
};

// ─── Skeleton Row ─────────────────────────────────────────────────────────────

const SkeletonRow = () => (
  <tr>
    {Array.from({ length: 13 }).map((_, i) => (
      <td key={i} style={{ padding: '14px 16px' }}>
        <div className="skeleton" style={{ height: 14, width: i === 0 ? 24 : i === 1 ? 60 : 80, borderRadius: 6 }} />
      </td>
    ))}
  </tr>
);

// ─── Empty State ──────────────────────────────────────────────────────────────

const EmptyState = ({ hasFilters, onClear, onAdd }: { hasFilters: boolean; onClear: () => void; onAdd: () => void }) => (
  <div
    style={{
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      padding: '80px 24px',
      gap: 20,
      textAlign: 'center',
    }}
  >
    <div
      style={{
        width: 96,
        height: 96,
        borderRadius: '50%',
        background: 'var(--accent-dim)',
        border: '1px solid rgba(0,212,170,0.2)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        marginBottom: 8,
        boxShadow: '0 0 40px rgba(0,212,170,0.15)',
      }}
    >
      <BookOpen size={40} color="var(--accent)" />
    </div>
    <div>
      <h3 style={{ fontSize: 20, fontWeight: 600, color: 'var(--text-primary)', marginBottom: 8 }}>
        {hasFilters ? 'No trades match your filters' : 'Your journal is empty'}
      </h3>
      <p style={{ fontSize: 14, color: 'var(--text-secondary)', maxWidth: 360, lineHeight: 1.7 }}>
        {hasFilters
          ? 'Try adjusting your search criteria or clearing the filters to see all trades.'
          : 'Start logging your trades to track performance, identify patterns, and grow as a trader.'}
      </p>
    </div>
    <div style={{ display: 'flex', gap: 12 }}>
      {hasFilters && (
        <button className="btn btn-secondary btn-sm" onClick={onClear}>
          <X size={14} /> Clear Filters
        </button>
      )}
      <button className="btn btn-primary btn-sm" onClick={onAdd}>
        <Plus size={14} /> Log Your First Trade
      </button>
    </div>
  </div>
);

// ─── Main Component ───────────────────────────────────────────────────────────

export default function Journal() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  // ── Local State ──────────────────────────────────────────────────────────
  const [filters, setFilters] = useState<Filters>(defaultFilters);
  const [showFilters, setShowFilters] = useState(false);
  const [page, setPage] = useState(1);
  const [limit] = useState(20);
  const [sortField, setSortField] = useState<SortField>('entryDate');
  const [sortDir, setSortDir] = useState<SortDir>('desc');
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

  // ── Build query params ────────────────────────────────────────────────────
  const queryParams = useMemo(() => {
    const params: Record<string, string | number> = { page, limit, sortBy: sortField, sortDir };
    if (filters.search) params.symbol = filters.search.toUpperCase();
    if (filters.market) params.market = filters.market;
    if (filters.direction) params.direction = filters.direction;
    if (filters.status) params.status = filters.status;
    if (filters.strategy) params.strategy = filters.strategy;
    if (filters.dateFrom) params.dateFrom = filters.dateFrom;
    if (filters.dateTo) params.dateTo = filters.dateTo;
    return params;
  }, [filters, page, limit, sortField, sortDir]);

  // ── Fetch Trades ──────────────────────────────────────────────────────────
  const { data, isLoading, isError } = useQuery<TradesResponse>({
    queryKey: ['trades', queryParams],
    queryFn: () => tradesApi.getAll(queryParams).then(r => r.data),
    placeholderData: (prev) => prev,
  });

  const trades: Trade[] = data?.data?.trades ?? [];
  const pagination = data?.data?.pagination;
  const totalPages = pagination?.totalPages ?? 1;
  const total = pagination?.total ?? 0;

  // ── Bulk Delete ───────────────────────────────────────────────────────────
  const bulkDeleteMutation = useMutation({
    mutationFn: (ids: string[]) => tradesApi.bulkDelete(ids),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['trades'] });
      setSelectedIds(new Set());
      setShowDeleteConfirm(false);
    },
  });

  // ── Sorting ───────────────────────────────────────────────────────────────
  const handleSort = useCallback((field: SortField) => {
    if (sortField === field) {
      setSortDir(d => (d === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortField(field);
      setSortDir('desc');
    }
    setPage(1);
  }, [sortField]);

  // ── Filter helpers ────────────────────────────────────────────────────────
  const setFilter = <K extends keyof Filters>(key: K, value: Filters[K]) => {
    setFilters(f => ({ ...f, [key]: value }));
    setPage(1);
  };

  const clearFilters = () => { setFilters(defaultFilters); setPage(1); };

  const hasActiveFilters = Object.values(filters).some(v => v !== '');

  // ── Selection ─────────────────────────────────────────────────────────────
  const allSelected = trades.length > 0 && trades.every(t => selectedIds.has(t.id));
  const someSelected = selectedIds.size > 0;

  const toggleSelectAll = () => {
    if (allSelected) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(trades.map(t => t.id)));
    }
  };

  const toggleSelect = (id: string) => {
    setSelectedIds(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id); else next.add(id);
      return next;
    });
  };

  // ── CSV Export ────────────────────────────────────────────────────────────
  const handleExport = () => {
    const toExport = someSelected ? trades.filter(t => selectedIds.has(t.id)) : trades;
    exportToCSV(toExport);
  };

  // ── Th helper ─────────────────────────────────────────────────────────────
  const Th = ({ label, field, align = 'left' }: { label: string; field?: SortField; align?: 'left' | 'right' }) => (
    <th
      style={{ textAlign: align, cursor: field ? 'pointer' : 'default', userSelect: 'none' }}
      onClick={() => field && handleSort(field)}
    >
      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 2 }}>
        {label}
        {field && <SortIcon field={field} sortField={sortField} sortDir={sortDir} />}
      </span>
    </th>
  );

  return (
    <div className="animate-fade-in" style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>

      {/* ── Page Header ──────────────────────────────────────────────────── */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12 }}>
        <div>
          <h1 style={{ fontSize: 22, fontWeight: 700, color: 'var(--text-primary)', marginBottom: 4 }}>
            Trade Journal
          </h1>
          <p style={{ fontSize: 13, color: 'var(--text-secondary)' }}>
            {total > 0 ? `${total} trade${total !== 1 ? 's' : ''} recorded` : 'Log and review every trade'}
          </p>
        </div>

        <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
          {someSelected && (
            <button
              className="btn btn-danger btn-sm"
              onClick={() => setShowDeleteConfirm(true)}
              disabled={bulkDeleteMutation.isPending}
            >
              <Trash2 size={14} />
              Delete {selectedIds.size} selected
            </button>
          )}
          <button className="btn btn-secondary btn-sm" onClick={handleExport} title="Export CSV">
            <Download size={14} /> Export CSV
          </button>
          <button
            className="btn btn-secondary btn-sm"
            onClick={() => setShowFilters(f => !f)}
            style={showFilters ? { borderColor: 'var(--accent)', color: 'var(--accent)' } : {}}
          >
            <SlidersHorizontal size={14} />
            Filters
            {hasActiveFilters && (
              <span
                style={{
                  width: 6, height: 6, borderRadius: '50%',
                  background: 'var(--accent)', display: 'inline-block', marginLeft: 2,
                }}
              />
            )}
          </button>
          <button className="btn btn-primary btn-sm" onClick={() => navigate('/journal/new')}>
            <Plus size={14} /> Add Trade
          </button>
        </div>
      </div>

      {/* ── Quick Search Bar ──────────────────────────────────────────────── */}
      <div style={{ position: 'relative' }}>
        <Search
          size={15}
          style={{
            position: 'absolute', left: 14, top: '50%', transform: 'translateY(-50%)',
            color: 'var(--text-muted)', pointerEvents: 'none',
          }}
        />
        <input
          className="form-input"
          placeholder="Search by symbol, e.g. NIFTY, RELIANCE…"
          value={filters.search}
          onChange={e => setFilter('search', e.target.value)}
          style={{ paddingLeft: 40, background: 'var(--bg-surface)' }}
        />
        {filters.search && (
          <button
            onClick={() => setFilter('search', '')}
            style={{
              position: 'absolute', right: 12, top: '50%', transform: 'translateY(-50%)',
              background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', padding: 4,
            }}
          >
            <X size={14} />
          </button>
        )}
      </div>

      {/* ── Advanced Filters Panel ────────────────────────────────────────── */}
      {showFilters && (
        <div
          className="card animate-fade-in"
          style={{ padding: '20px 24px' }}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
            <span style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: 6 }}>
              <Filter size={13} /> Advanced Filters
            </span>
            {hasActiveFilters && (
              <button
                className="btn btn-ghost btn-sm"
                onClick={clearFilters}
                style={{ fontSize: 12, padding: '4px 10px' }}
              >
                <X size={12} /> Clear all
              </button>
            )}
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))', gap: 14 }}>
            {/* Market */}
            <div className="form-group">
              <label className="form-label">Market</label>
              <select
                className="form-input form-select"
                value={filters.market}
                onChange={e => setFilter('market', e.target.value)}
              >
                <option value="">All Markets</option>
                {MARKETS.map(m => <option key={m} value={m}>{m}</option>)}
              </select>
            </div>

            {/* Direction */}
            <div className="form-group">
              <label className="form-label">Direction</label>
              <select
                className="form-input form-select"
                value={filters.direction}
                onChange={e => setFilter('direction', e.target.value)}
              >
                <option value="">Both</option>
                <option value="LONG">Long</option>
                <option value="SHORT">Short</option>
              </select>
            </div>

            {/* Status */}
            <div className="form-group">
              <label className="form-label">Status</label>
              <select
                className="form-input form-select"
                value={filters.status}
                onChange={e => setFilter('status', e.target.value)}
              >
                <option value="">All Statuses</option>
                <option value="OPEN">Open</option>
                <option value="CLOSED">Closed</option>
                <option value="CANCELLED">Cancelled</option>
              </select>
            </div>

            {/* Strategy */}
            <div className="form-group">
              <label className="form-label">Strategy</label>
              <input
                className="form-input"
                placeholder="e.g. Breakout, ORB…"
                value={filters.strategy}
                onChange={e => setFilter('strategy', e.target.value)}
              />
            </div>

            {/* Date From */}
            <div className="form-group">
              <label className="form-label">From Date</label>
              <input
                type="date"
                className="form-input"
                value={filters.dateFrom}
                onChange={e => setFilter('dateFrom', e.target.value)}
                style={{ colorScheme: 'dark' }}
              />
            </div>

            {/* Date To */}
            <div className="form-group">
              <label className="form-label">To Date</label>
              <input
                type="date"
                className="form-input"
                value={filters.dateTo}
                onChange={e => setFilter('dateTo', e.target.value)}
                style={{ colorScheme: 'dark' }}
              />
            </div>
          </div>
        </div>
      )}

      {/* ── Active Filter Pills ───────────────────────────────────────────── */}
      {hasActiveFilters && (
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center' }}>
          <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>Active:</span>
          {Object.entries(filters).map(([key, value]) => {
            if (!value) return null;
            const labels: Record<string, string> = {
              search: 'Symbol', market: 'Market', direction: 'Direction',
              status: 'Status', strategy: 'Strategy', dateFrom: 'From', dateTo: 'To',
            };
            return (
              <span
                key={key}
                className="badge badge-accent"
                style={{ cursor: 'pointer', gap: 6 }}
                onClick={() => setFilter(key as keyof Filters, '')}
              >
                {labels[key]}: {value}
                <X size={10} />
              </span>
            );
          })}
        </div>
      )}

      {/* ── Table Card ────────────────────────────────────────────────────── */}
      <div
        className="card"
        style={{ overflow: 'hidden', border: '1px solid var(--border)' }}
      >
        {/* Bulk action bar */}
        {someSelected && (
          <div
            style={{
              padding: '10px 20px',
              background: 'var(--accent-dim)',
              borderBottom: '1px solid rgba(0,212,170,0.15)',
              display: 'flex',
              alignItems: 'center',
              gap: 12,
              fontSize: 13,
            }}
          >
            <CheckSquare size={15} color="var(--accent)" />
            <span style={{ color: 'var(--accent)', fontWeight: 600 }}>
              {selectedIds.size} trade{selectedIds.size !== 1 ? 's' : ''} selected
            </span>
            <button
              className="btn btn-danger btn-sm"
              onClick={() => setShowDeleteConfirm(true)}
              disabled={bulkDeleteMutation.isPending}
              style={{ marginLeft: 'auto' }}
            >
              <Trash2 size={13} />
              {bulkDeleteMutation.isPending ? 'Deleting…' : 'Delete Selected'}
            </button>
            <button
              className="btn btn-ghost btn-sm"
              onClick={() => setSelectedIds(new Set())}
            >
              Deselect all
            </button>
          </div>
        )}

        {/* Table wrapper */}
        <div style={{ overflowX: 'auto' }}>
          <table className="data-table">
            <thead>
              <tr>
                <th style={{ width: 44, paddingLeft: 20 }}>
                  <button
                    onClick={toggleSelectAll}
                    style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', padding: 0 }}
                    title={allSelected ? 'Deselect all' : 'Select all'}
                  >
                    {allSelected ? <CheckSquare size={15} color="var(--accent)" /> : <Square size={15} />}
                  </button>
                </th>
                <th style={{ width: 48 }}>#</th>
                <Th label="Symbol" field="symbol" />
                <Th label="Market" field="market" />
                <Th label="Direction" field="direction" />
                <th>Status</th>
                <Th label="Entry Date" field="entryDate" />
                <Th label="Entry ₹" field="entryPrice" align="right" />
                <Th label="Exit ₹" field="exitPrice" align="right" />
                <Th label="Qty" field="quantity" align="right" />
                <Th label="PnL" field="pnl" align="right" />
                <Th label="R:R" field="riskRewardRatio" align="right" />
                <Th label="Strategy" field="strategy" />
                <Th label="Emotion" field="emotion" />
                <th style={{ textAlign: 'center' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {isLoading && Array.from({ length: 8 }).map((_, i) => <SkeletonRow key={i} />)}

              {isError && (
                <tr>
                  <td colSpan={15} style={{ padding: '40px 24px', textAlign: 'center', color: 'var(--loss)', fontSize: 14 }}>
                    ⚠ Failed to load trades. Please try refreshing.
                  </td>
                </tr>
              )}

              {!isLoading && !isError && trades.length === 0 && (
                <tr>
                  <td colSpan={15} style={{ padding: 0 }}>
                    <EmptyState
                      hasFilters={hasActiveFilters}
                      onClear={clearFilters}
                      onAdd={() => navigate('/journal/new')}
                    />
                  </td>
                </tr>
              )}

              {!isLoading && trades.map((trade, idx) => {
                const pnl = trade.pnl ?? 0;
                const pnlClass = getPnLClass(pnl);
                const pnlSign = getPnLSign(pnl);
                const isSelected = selectedIds.has(trade.id);
                const rowNum = (page - 1) * limit + idx + 1;

                return (
                  <tr
                    key={trade.id}
                    onClick={() => navigate(`/journal/${trade.id}`)}
                    style={{
                      cursor: 'pointer',
                      background: isSelected ? 'rgba(0,212,170,0.05)' : undefined,
                      transition: 'background 0.15s',
                    }}
                  >
                    {/* Checkbox */}
                    <td
                      style={{ paddingLeft: 20 }}
                      onClick={e => { e.stopPropagation(); toggleSelect(trade.id); }}
                    >
                      <button
                        style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', padding: 0 }}
                      >
                        {isSelected
                          ? <CheckSquare size={15} color="var(--accent)" />
                          : <Square size={15} />}
                      </button>
                    </td>

                    {/* Row number */}
                    <td style={{ color: 'var(--text-muted)', fontFamily: 'var(--font-mono)', fontSize: 12 }}>
                      {rowNum}
                    </td>

                    {/* Symbol */}
                    <td>
                      <span
                        style={{
                          fontWeight: 700,
                          fontFamily: 'var(--font-mono)',
                          fontSize: 13,
                          color: 'var(--text-primary)',
                          letterSpacing: '0.3px',
                        }}
                      >
                        {trade.symbol}
                      </span>
                    </td>

                    {/* Market */}
                    <td><MarketBadge market={trade.market} /></td>

                    {/* Direction */}
                    <td><DirectionBadge direction={trade.direction} /></td>

                    {/* Status */}
                    <td><StatusBadge status={trade.status} /></td>

                    {/* Entry Date */}
                    <td style={{ color: 'var(--text-secondary)', fontSize: 12, whiteSpace: 'nowrap' }}>
                      {formatDate(trade.entryDate, 'dd MMM yy')}
                    </td>

                    {/* Entry Price */}
                    <td style={{ textAlign: 'right', fontFamily: 'var(--font-mono)', fontSize: 12, color: 'var(--text-secondary)' }}>
                      {formatCurrency(trade.entryPrice)}
                    </td>

                    {/* Exit Price */}
                    <td style={{ textAlign: 'right', fontFamily: 'var(--font-mono)', fontSize: 12, color: 'var(--text-secondary)' }}>
                      {trade.exitPrice != null ? formatCurrency(trade.exitPrice) : <span style={{ color: 'var(--text-disabled)' }}>—</span>}
                    </td>

                    {/* Quantity */}
                    <td style={{ textAlign: 'right', fontFamily: 'var(--font-mono)', fontSize: 12, color: 'var(--text-secondary)' }}>
                      {trade.quantity.toLocaleString('en-IN')}
                    </td>

                    {/* PnL */}
                    <td style={{ textAlign: 'right' }}>
                      {trade.pnl != null ? (
                        <span
                          className={`num ${pnlClass}`}
                          style={{
                            fontFamily: 'var(--font-mono)',
                            fontSize: 13,
                            fontWeight: 600,
                            display: 'inline-block',
                            padding: '2px 8px',
                            borderRadius: 6,
                            background: pnl > 0 ? 'var(--profit-dim)' : pnl < 0 ? 'var(--loss-dim)' : 'transparent',
                          }}
                        >
                          {pnlSign}{formatCurrency(Math.abs(pnl))}
                        </span>
                      ) : (
                        <span style={{ color: 'var(--text-disabled)', fontFamily: 'var(--font-mono)', fontSize: 12 }}>—</span>
                      )}
                    </td>

                    {/* R:R */}
                    <td style={{ textAlign: 'right' }}>
                      {trade.riskRewardRatio != null ? (
                        <span
                          style={{
                            fontFamily: 'var(--font-mono)',
                            fontSize: 12,
                            fontWeight: 600,
                            color: trade.riskRewardRatio >= 2
                              ? 'var(--profit)'
                              : trade.riskRewardRatio >= 1
                              ? 'var(--warning)'
                              : 'var(--loss)',
                          }}
                        >
                          {trade.riskRewardRatio.toFixed(1)}R
                        </span>
                      ) : (
                        <span style={{ color: 'var(--text-disabled)', fontFamily: 'var(--font-mono)', fontSize: 12 }}>—</span>
                      )}
                    </td>

                    {/* Strategy */}
                    <td>
                      {trade.strategy ? (
                        <span
                          style={{
                            fontSize: 12,
                            color: 'var(--text-secondary)',
                            background: 'var(--bg-hover)',
                            padding: '2px 8px',
                            borderRadius: 6,
                            whiteSpace: 'nowrap',
                            border: '1px solid var(--border)',
                          }}
                        >
                          {trade.strategy}
                        </span>
                      ) : (
                        <span style={{ color: 'var(--text-disabled)', fontSize: 12 }}>—</span>
                      )}
                    </td>

                    {/* Emotion */}
                    <td>
                      {trade.emotion ? (
                        <span
                          style={{
                            fontSize: 12,
                            color: 'var(--text-secondary)',
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: 5,
                            whiteSpace: 'nowrap',
                          }}
                        >
                          <span style={{ fontSize: 15 }}>{getEmotionEmoji(trade.emotion)}</span>
                          <span style={{ textTransform: 'capitalize', fontSize: 11 }}>
                            {trade.emotion.charAt(0) + trade.emotion.slice(1).toLowerCase()}
                          </span>
                        </span>
                      ) : (
                        <span style={{ color: 'var(--text-disabled)', fontSize: 12 }}>—</span>
                      )}
                    </td>

                    {/* Actions */}
                    <td
                      style={{ textAlign: 'center' }}
                      onClick={e => e.stopPropagation()}
                    >
                      <div style={{ display: 'flex', gap: 6, justifyContent: 'center' }}>
                        <button
                          className="btn btn-ghost btn-icon"
                          title="View trade"
                          onClick={() => navigate(`/journal/${trade.id}`)}
                          style={{ width: 30, height: 30 }}
                        >
                          <Eye size={14} />
                        </button>
                        <button
                          className="btn btn-ghost btn-icon"
                          title="Delete trade"
                          onClick={() => {
                            setSelectedIds(new Set([trade.id]));
                            setShowDeleteConfirm(true);
                          }}
                          style={{ width: 30, height: 30, color: 'var(--loss)' }}
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* ── Pagination footer ────────────────────────────────────────────── */}
        {!isLoading && trades.length > 0 && (
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              padding: '14px 20px',
              borderTop: '1px solid var(--border)',
              background: 'var(--bg-surface)',
              flexWrap: 'wrap',
              gap: 12,
            }}
          >
            <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>
              Showing{' '}
              <span style={{ color: 'var(--text-primary)', fontWeight: 600 }}>
                {(page - 1) * limit + 1}–{Math.min(page * limit, total)}
              </span>{' '}
              of{' '}
              <span style={{ color: 'var(--text-primary)', fontWeight: 600 }}>{total}</span>{' '}
              trades
            </span>

            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <button
                className="btn btn-secondary btn-sm"
                disabled={page <= 1}
                onClick={() => setPage(p => p - 1)}
                style={{ padding: '6px 12px' }}
              >
                <ChevronLeft size={15} /> Prev
              </button>

              {/* Page numbers */}
              <div style={{ display: 'flex', gap: 4 }}>
                {Array.from({ length: Math.min(totalPages, 7) }, (_, i) => {
                  // Show first, last, current ±1, and ellipsis
                  let pageNum: number | null = null;
                  if (totalPages <= 7) {
                    pageNum = i + 1;
                  } else {
                    const pages = new Set([1, totalPages, page - 1, page, page + 1].filter(p => p >= 1 && p <= totalPages));
                    const sorted = [...pages].sort((a, b) => a - b);
                    pageNum = sorted[i] ?? null;
                  }
                  if (!pageNum) return null;
                  const isActive = pageNum === page;
                  return (
                    <button
                      key={pageNum}
                      onClick={() => setPage(pageNum!)}
                      style={{
                        width: 32,
                        height: 32,
                        borderRadius: 'var(--radius-sm)',
                        border: isActive ? '1px solid var(--accent)' : '1px solid var(--border)',
                        background: isActive ? 'var(--accent-dim)' : 'transparent',
                        color: isActive ? 'var(--accent)' : 'var(--text-muted)',
                        fontSize: 12,
                        fontWeight: isActive ? 600 : 400,
                        cursor: 'pointer',
                        fontFamily: 'var(--font-mono)',
                        transition: 'all 0.15s',
                      }}
                    >
                      {pageNum}
                    </button>
                  );
                })}
              </div>

              <button
                className="btn btn-secondary btn-sm"
                disabled={page >= totalPages}
                onClick={() => setPage(p => p + 1)}
                style={{ padding: '6px 12px' }}
              >
                Next <ChevronRight size={15} />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* ── Delete Confirmation Modal ──────────────────────────────────────── */}
      {showDeleteConfirm && (
        <div className="modal-overlay" onClick={() => !bulkDeleteMutation.isPending && setShowDeleteConfirm(false)}>
          <div className="modal-content" style={{ maxWidth: 420, padding: 32 }} onClick={e => e.stopPropagation()}>
            <div
              style={{
                width: 56,
                height: 56,
                borderRadius: '50%',
                background: 'var(--loss-dim)',
                border: '1px solid rgba(255,82,82,0.2)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                marginBottom: 20,
              }}
            >
              <Trash2 size={24} color="var(--loss)" />
            </div>

            <h3 style={{ fontSize: 18, fontWeight: 700, marginBottom: 10, color: 'var(--text-primary)' }}>
              Delete {selectedIds.size} Trade{selectedIds.size !== 1 ? 's' : ''}?
            </h3>
            <p style={{ fontSize: 14, color: 'var(--text-secondary)', lineHeight: 1.7, marginBottom: 28 }}>
              This action cannot be undone. The selected trade{selectedIds.size !== 1 ? 's' : ''} and all associated data will be permanently removed from your journal.
            </p>

            <div style={{ display: 'flex', gap: 12 }}>
              <button
                className="btn btn-secondary"
                style={{ flex: 1 }}
                onClick={() => { setShowDeleteConfirm(false); setSelectedIds(new Set()); }}
                disabled={bulkDeleteMutation.isPending}
              >
                Cancel
              </button>
              <button
                className="btn btn-danger"
                style={{ flex: 1 }}
                onClick={() => bulkDeleteMutation.mutate([...selectedIds])}
                disabled={bulkDeleteMutation.isPending}
              >
                <Trash2 size={14} />
                {bulkDeleteMutation.isPending ? 'Deleting…' : 'Delete'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
