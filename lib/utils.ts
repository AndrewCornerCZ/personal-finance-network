import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatCurrency(amount: number, currency = 'CZK'): string {
  return new Intl.NumberFormat('cs-CZ', {
    style: 'currency',
    currency,
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(amount);
}

export function formatPercent(value: number, decimals = 1): string {
  return `${(value * 100).toFixed(decimals)}%`;
}

export function formatDate(dateStr: string): string {
  return new Intl.DateTimeFormat('cs-CZ', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  }).format(new Date(dateStr));
}

export function formatMonthYear(monthStr: string): string {
  const [year, month] = monthStr.split('-');
  return new Intl.DateTimeFormat('cs-CZ', { month: 'long', year: 'numeric' }).format(
    new Date(parseInt(year), parseInt(month) - 1, 1)
  );
}

export function getPriorityColor(priority: 'high' | 'medium' | 'low'): string {
  return { high: '#ef4444', medium: '#f59e0b', low: '#10b981' }[priority];
}

export function getTrendIcon(trend: 'up' | 'down' | 'stable'): string {
  return { up: '↑', down: '↓', stable: '→' }[trend];
}

export function getAnomalyLevel(score: number): 'critical' | 'high' | 'medium' {
  if (score >= 0.9) return 'critical';
  if (score >= 0.7) return 'high';
  return 'medium';
}

export function currentMonth(): string {
  return new Date().toISOString().slice(0, 7);
}

export function monthsAgo(n: number): string {
  const d = new Date();
  d.setMonth(d.getMonth() - n);
  return d.toISOString().slice(0, 7);
}
