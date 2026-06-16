import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { format, formatDistanceToNow } from 'date-fns';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatCurrency(value: number, currency = 'INR'): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency,
    maximumFractionDigits: 2,
    minimumFractionDigits: 0,
  }).format(value);
}

export function formatNumber(value: number, decimals = 2): string {
  return new Intl.NumberFormat('en-IN', {
    maximumFractionDigits: decimals,
    minimumFractionDigits: 0,
  }).format(value);
}

export function formatPercent(value: number, decimals = 2): string {
  return `${value >= 0 ? '+' : ''}${value.toFixed(decimals)}%`;
}

export function formatDate(date: string | Date, fmt = 'dd MMM yyyy'): string {
  return format(new Date(date), fmt);
}

export function formatDateTime(date: string | Date): string {
  return format(new Date(date), 'dd MMM yyyy, HH:mm');
}

export function timeAgo(date: string | Date): string {
  return formatDistanceToNow(new Date(date), { addSuffix: true });
}

export function getPnLClass(value: number): string {
  if (value > 0) return 'profit';
  if (value < 0) return 'loss';
  return 'neutral';
}

export function getPnLSign(value: number): string {
  return value >= 0 ? '+' : '';
}

export function getEmotionEmoji(emotion: string): string {
  const map: Record<string, string> = {
    CALM: '😌', CONFIDENT: '💪', ANXIOUS: '😰', FEARFUL: '😨',
    GREEDY: '🤑', EXCITED: '🤩', FRUSTRATED: '😤', NEUTRAL: '😐',
    FOMO: '😱', REVENGE: '😡',
  };
  return map[emotion] || '😐';
}

export function getMarketColor(market: string): string {
  const map: Record<string, string> = {
    STOCKS: '#00d4aa', OPTIONS: '#448aff', FUTURES: '#ffb300',
    FOREX: '#e040fb', CRYPTO: '#ff9100', COMMODITIES: '#69f0ae',
    INDICES: '#40c4ff',
  };
  return map[market] || '#8892a4';
}

export function truncate(str: string, length: number): string {
  return str.length > length ? str.slice(0, length) + '...' : str;
}

export function getRRColor(rr: number): string {
  if (rr >= 2) return 'var(--profit)';
  if (rr >= 1) return 'var(--warning)';
  return 'var(--loss)';
}

export const MARKETS = ['STOCKS', 'OPTIONS', 'FUTURES', 'FOREX', 'CRYPTO', 'COMMODITIES', 'INDICES'];
export const EMOTIONS = ['CALM', 'CONFIDENT', 'ANXIOUS', 'FEARFUL', 'GREEDY', 'EXCITED', 'FRUSTRATED', 'NEUTRAL', 'FOMO', 'REVENGE'];
export const DIRECTIONS = ['LONG', 'SHORT'];
export const TIMEFRAMES = ['1m', '3m', '5m', '15m', '30m', '1h', '4h', '1D', '1W'];
