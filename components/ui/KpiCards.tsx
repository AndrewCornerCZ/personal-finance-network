'use client';

import { useEffect, useState } from 'react';
import { TrendingUp, TrendingDown, PiggyBank, Percent } from 'lucide-react';
import { formatCurrency } from '@/lib/utils';

type CashflowResponse = {
  totalIncome: number;
  totalExpenses: number;
  netCashflow: number;
  savingsRate: number;
};

function computeChange(current: number, previous: number): { label: string; positive: boolean } {
  if (previous === 0) return { label: current > 0 ? 'nové' : '–', positive: current >= 0 };
  const pct = ((current - previous) / previous) * 100;
  const sign = pct >= 0 ? '+' : '';
  return { label: `${sign}${pct.toFixed(1)}%`, positive: pct >= 0 };
}

export function KpiCards({ month }: { month: string }) {
  const [data, setData] = useState<CashflowResponse | null>(null);
  const [prevData, setPrevData] = useState<CashflowResponse | null>(null);

  useEffect(() => {
    (async () => {
      try {
        const res = await fetch(`/api/analytics/cashflow?month=${month}`);
        if (res.ok) {
          const json = await res.json();
          setData(json.data as CashflowResponse);
        }

        // Fetch previous month for comparison
        const [y, m] = month.split('-').map(Number);
        const prevDate = new Date(y, m - 2, 1);
        const prevMonth = prevDate.toISOString().slice(0, 7);
        const prevRes = await fetch(`/api/analytics/cashflow?month=${prevMonth}`);
        if (prevRes.ok) {
          const prevJson = await prevRes.json();
          setPrevData(prevJson.data as CashflowResponse);
        }
      } catch {
        // keep null
      }
    })();
  }, [month]);

  if (!data) {
    return (
      <div className="grid grid-cols-4 gap-4">
        {Array(4).fill(0).map((_, i) => <div key={i} className="card shimmer h-28" />)}
      </div>
    );
  }

  const incomeChange = computeChange(data.totalIncome, prevData?.totalIncome || 0);
  const expenseChange = computeChange(data.totalExpenses, prevData?.totalExpenses || 0);
  const cashflowChange = computeChange(data.netCashflow, prevData?.netCashflow || 0);
  const savingsLabel = data.savingsRate >= 0.3 ? 'výborné' : data.savingsRate >= 0.15 ? 'dobré' : 'nízké';

  const kpis = [
    {
      label: 'Celkové příjmy',
      value: formatCurrency(data.totalIncome),
      icon: TrendingUp,
      color: 'var(--success)',
      bg: 'rgba(0,212,170,0.08)',
      change: incomeChange.label,
      changePositive: incomeChange.positive,
    },
    {
      label: 'Celkové výdaje',
      value: formatCurrency(data.totalExpenses),
      icon: TrendingDown,
      color: 'var(--danger)',
      bg: 'rgba(239,68,68,0.08)',
      change: expenseChange.label,
      changePositive: !expenseChange.positive, // lower expenses is positive
    },
    {
      label: 'Čistý cashflow',
      value: formatCurrency(data.netCashflow),
      icon: PiggyBank,
      color: 'var(--accent)',
      bg: 'var(--accent-muted)',
      change: cashflowChange.label,
      changePositive: cashflowChange.positive,
    },
    {
      label: 'Míra úspor',
      value: `${(data.savingsRate * 100).toFixed(1)}%`,
      icon: Percent,
      color: '#f59e0b',
      bg: 'rgba(245,158,11,0.08)',
      change: savingsLabel,
      changePositive: data.savingsRate >= 0.15,
    },
  ];

  return (
    <div className="grid grid-cols-4 gap-4">
      {kpis.map((kpi, i) => {
        const Icon = kpi.icon;
        return (
          <div key={i} className="card" style={{ animationDelay: `${i * 0.08}s` }}>
            <div className="flex items-start justify-between mb-4">
              <div className="w-9 h-9 rounded-xl flex items-center justify-center" style={{ background: kpi.bg }}>
                <Icon size={16} style={{ color: kpi.color }} />
              </div>
              <span className={`badge ${kpi.changePositive ? 'badge-success' : 'badge-danger'}`}>
                {kpi.change}
              </span>
            </div>
            <div className="text-2xl font-bold num-display mb-1" style={{ color: kpi.color }}>
              {kpi.value}
            </div>
            <div className="text-xs" style={{ color: 'var(--text-muted)' }}>
              {kpi.label}
            </div>
          </div>
        );
      })}
    </div>
  );
}
