'use client';

import { useEffect, useState } from 'react';
import { KpiCards } from '@/components/ui/KpiCards';
import { GoalCards } from '@/components/ui/GoalCards';
import { RecentTransactions } from '@/components/ui/RecentTransactions';
import { AnomalyAlert } from '@/components/ui/AnomalyAlert';
import { CashflowCardClient } from '@/components/charts/CashflowCardClient';
import { BudgetProgressClient } from '@/components/ui/BudgetProgressClient';
import { formatCurrency, formatMonthYear } from '@/lib/utils';

type UserData = {
  name: string;
  currency: string;
  totalBalance: number;
  banks: string[];
  monthlyChange: number;
  currentMonth: string;
};

export default function DashboardPage() {
  const [user, setUser] = useState<UserData | null>(null);
  const month = user?.currentMonth || new Date().toISOString().slice(0, 7);

  useEffect(() => {
    (async () => {
      try {
        const res = await fetch('/api/user');
        if (res.ok) {
          const json = await res.json();
          setUser(json.data as UserData);
        }
      } catch {
        // fallback to current month
      }
    })();
  }, []);

  const monthLabel = formatMonthYear(month).toUpperCase();

  return (
    <div className="space-y-8 animate-in">
      {/* Header */}
      <div className="flex items-end justify-between">
        <div>
          <div className="text-xs font-mono mb-1" style={{ color: 'var(--accent)', letterSpacing: '0.1em' }}>
            {monthLabel}
          </div>
          <h1 className="text-3xl font-bold" style={{ fontFamily: 'var(--font-display)' }}>
            Přehled financí
          </h1>
          <p className="text-sm mt-1" style={{ color: 'var(--text-secondary)' }}>
            {user ? `${user.name} · ${user.banks.join(' + ')}` : ''}
          </p>
        </div>
        <div className="text-right">
          <div className="text-xs mb-1" style={{ color: 'var(--text-muted)' }}>Celkový zůstatek</div>
          <div className="text-2xl font-bold num-display" style={{ color: 'var(--success)' }}>
            {user ? formatCurrency(user.totalBalance, user.currency) : '–'}
          </div>
          <div className="text-xs" style={{ color: 'var(--text-muted)' }}>
            {user ? `${user.monthlyChange >= 0 ? '+' : ''}${formatCurrency(user.monthlyChange, user.currency)} tento měsíc` : ''}
          </div>
        </div>
      </div>

      {/* Anomaly Alert */}
      <AnomalyAlert />

      {/* KPIs */}
      <KpiCards month={month} />

      {/* Cashflow chart + Budget */}
      <div className="grid grid-cols-3 gap-6">
        <div className="col-span-2">
          <CashflowCardClient month={month} />
        </div>
        <div>
          <BudgetProgressClient month={month} />
        </div>
      </div>

      {/* Goals + Transactions */}
      <div className="grid grid-cols-2 gap-6">
        <GoalCards />
        <RecentTransactions />
      </div>
    </div>
  );
}
