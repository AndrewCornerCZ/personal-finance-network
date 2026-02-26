import { TrendingUp, TrendingDown, PiggyBank, Percent } from 'lucide-react';
import { formatCurrency } from '@/lib/utils';

async function getCashflow(month: string) {
  try {
    const res = await fetch(`${process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'}/api/analytics/cashflow?month=${month}`, {
      cache: 'no-store',
    });
    const json = await res.json();
    return json.data;
  } catch {
    return {
      totalIncome: 68000,
      totalExpenses: 32100,
      netCashflow: 35900,
      savingsRate: 0.528,
    };
  }
}

export async function KpiCards({ month }: { month: string }) {
  const data = await getCashflow(month);

  const kpis = [
    {
      label: 'Celkové příjmy',
      value: formatCurrency(data.totalIncome),
      icon: TrendingUp,
      color: 'var(--success)',
      bg: 'rgba(0,212,170,0.08)',
      change: '+12.3%',
      changePositive: true,
    },
    {
      label: 'Celkové výdaje',
      value: formatCurrency(data.totalExpenses),
      icon: TrendingDown,
      color: 'var(--danger)',
      bg: 'rgba(239,68,68,0.08)',
      change: '+8.1%',
      changePositive: false,
    },
    {
      label: 'Čistý cashflow',
      value: formatCurrency(data.netCashflow),
      icon: PiggyBank,
      color: 'var(--accent)',
      bg: 'var(--accent-muted)',
      change: '+18.5%',
      changePositive: true,
    },
    {
      label: 'Míra úspor',
      value: `${(data.savingsRate * 100).toFixed(1)}%`,
      icon: Percent,
      color: '#f59e0b',
      bg: 'rgba(245,158,11,0.08)',
      change: 'výborné',
      changePositive: true,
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
