import { Suspense } from 'react';
import { CashflowCard } from '@/components/charts/CashflowCard';
import { KpiCards } from '@/components/ui/KpiCards';
import { BudgetProgress } from '@/components/ui/BudgetProgress';
import { GoalCards } from '@/components/ui/GoalCards';
import { RecentTransactions } from '@/components/ui/RecentTransactions';
import { AnomalyAlert } from '@/components/ui/AnomalyAlert';

export default function DashboardPage() {
  const month = '2024-02';

  return (
    <div className="space-y-8 animate-in">
      {/* Header */}
      <div className="flex items-end justify-between">
        <div>
          <div className="text-xs font-mono mb-1" style={{ color: 'var(--accent)', letterSpacing: '0.1em' }}>
            ÚNOR 2024
          </div>
          <h1 className="text-3xl font-bold" style={{ fontFamily: 'var(--font-display)' }}>
            Přehled financí
          </h1>
          <p className="text-sm mt-1" style={{ color: 'var(--text-secondary)' }}>
            Jan Novák · Komerční banka + Revolut
          </p>
        </div>
        <div className="text-right">
          <div className="text-xs mb-1" style={{ color: 'var(--text-muted)' }}>Celkový zůstatek</div>
          <div className="text-2xl font-bold num-display" style={{ color: 'var(--success)' }}>
            543 400 Kč
          </div>
          <div className="text-xs" style={{ color: 'var(--text-muted)' }}>
            +35 900 Kč tento měsíc
          </div>
        </div>
      </div>

      {/* Anomaly Alert */}
      <Suspense fallback={null}>
        <AnomalyAlert />
      </Suspense>

      {/* KPIs */}
      <Suspense fallback={<div className="grid grid-cols-4 gap-4">{Array(4).fill(0).map((_, i) => <div key={i} className="card shimmer h-28" />)}</div>}>
        <KpiCards month={month} />
      </Suspense>

      {/* Cashflow chart + Budget */}
      <div className="grid grid-cols-3 gap-6">
        <div className="col-span-2">
          <Suspense fallback={<div className="card shimmer h-64" />}>
            <CashflowCard month={month} />
          </Suspense>
        </div>
        <div>
          <Suspense fallback={<div className="card shimmer h-64" />}>
            <BudgetProgress month={month} />
          </Suspense>
        </div>
      </div>

      {/* Goals + Transactions */}
      <div className="grid grid-cols-2 gap-6">
        <Suspense fallback={<div className="card shimmer h-64" />}>
          <GoalCards />
        </Suspense>
        <Suspense fallback={<div className="card shimmer h-64" />}>
          <RecentTransactions />
        </Suspense>
      </div>
    </div>
  );
}
