'use client';

import { useEffect, useState } from 'react';
import { CashflowChart } from './CashflowChart';
import { formatCurrency } from '@/lib/utils';

type CashflowData = {
  totalIncome: number;
  totalExpenses: number;
  netCashflow: number;
};

export function CashflowCardClient({ month }: { month: string }) {
  const [data, setData] = useState<CashflowData>({ totalIncome: 0, totalExpenses: 0, netCashflow: 0 });

  useEffect(() => {
    (async () => {
      try {
        const res = await fetch(`/api/analytics/cashflow?month=${month}`);
        if (res.ok) {
          const json = await res.json();
          setData(json.data as CashflowData);
        }
      } catch {
        // keep defaults
      }
    })();
  }, [month]);

  return (
    <div className="card h-full">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h2 className="font-semibold text-base" style={{ fontFamily: 'var(--font-display)' }}>
            Cashflow
          </h2>
          <p className="text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>
            Poslední 5 měsíců
          </p>
        </div>
        <div className="flex items-center gap-4 text-xs">
          <div className="flex items-center gap-1.5">
            <div className="w-3 h-3 rounded-sm" style={{ background: 'var(--success)' }} />
            <span style={{ color: 'var(--text-secondary)' }}>Příjmy</span>
          </div>
          <div className="flex items-center gap-1.5">
            <div className="w-3 h-3 rounded-sm" style={{ background: 'var(--accent)' }} />
            <span style={{ color: 'var(--text-secondary)' }}>Výdaje</span>
          </div>
        </div>
      </div>
      <CashflowChart />
      <div className="flex items-center gap-6 mt-4 pt-4" style={{ borderTop: '1px solid var(--border)' }}>
        <div>
          <div className="text-xs mb-1" style={{ color: 'var(--text-muted)' }}>Příjmy</div>
          <div className="font-mono font-semibold" style={{ color: 'var(--success)' }}>
            {formatCurrency(data.totalIncome)}
          </div>
        </div>
        <div>
          <div className="text-xs mb-1" style={{ color: 'var(--text-muted)' }}>Výdaje</div>
          <div className="font-mono font-semibold" style={{ color: 'var(--danger)' }}>
            {formatCurrency(data.totalExpenses)}
          </div>
        </div>
        <div className="ml-auto">
          <div className="text-xs mb-1" style={{ color: 'var(--text-muted)' }}>Čistý cashflow</div>
          <div className="font-mono font-bold text-lg" style={{ color: 'var(--accent)' }}>
            {data.netCashflow >= 0 ? '+' : ''}
            {formatCurrency(data.netCashflow)}
          </div>
        </div>
      </div>
    </div>
  );
}
