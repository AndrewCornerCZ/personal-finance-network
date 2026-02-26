'use client';

import { useEffect, useState } from 'react';
import { formatCurrency } from '@/lib/utils';

type Item = {
  category: string;
  color: string;
  planned: number;
  actual: number;
  remaining: number;
  percentageUsed: number;
};

export function BudgetProgressClient({ month }: { month: string }) {
  const [items, setItems] = useState<Item[]>([]);

  useEffect(() => {
    (async () => {
      try {
        const id = `budget-${month}`;
        const res = await fetch(`/api/budgets/${id}/vs-actual`);
        if (res.ok) {
          const json = await res.json();
          setItems((json.data || []) as Item[]);
        }
      } catch {
        setItems([]);
      }
    })();
  }, [month]);

  const totalPlanned = items.reduce((s, b) => s + b.planned, 0);
  const totalActual = items.reduce((s, b) => s + b.actual, 0);
  const adherence = totalPlanned > 0 ? Math.round((totalActual / totalPlanned) * 100) : 0;

  return (
    <div className="card h-full">
      <div className="flex items-center justify-between mb-5">
        <div>
          <h2 className="font-semibold text-base" style={{ fontFamily: 'var(--font-display)' }}>
            Rozpočet
          </h2>
          <p className="text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>{month}</p>
        </div>
        <span className="badge badge-success">{adherence}% plnění</span>
      </div>
      
      <div className="space-y-4">
        {items.map((item) => {
          const pct = Math.min(100, Math.round((item.actual / item.planned) * 100));
          const over = item.actual > item.planned;
          return (
            <div key={item.category}>
              <div className="flex items-center justify-between mb-1.5 text-xs">
                <div className="flex items-center gap-2">
                  <div className="w-2 h-2 rounded-full" style={{ background: item.color }} />
                  <span style={{ color: 'var(--text-secondary)' }}>{item.category}</span>
                </div>
                <span className={over ? 'text-red-400 font-mono' : 'font-mono'} style={{ color: over ? 'var(--danger)' : 'var(--text-muted)' }}>
                  {formatCurrency(item.actual)} / {formatCurrency(item.planned)}
                </span>
              </div>
              <div className="progress-bar">
                <div
                  className="progress-fill"
                  style={{
                    width: `${pct}%`,
                    background: over
                      ? 'var(--danger)'
                      : pct > 85
                      ? 'var(--warning)'
                      : item.color,
                  }}
                />
              </div>
            </div>
          );
        })}
      </div>

      <div className="mt-5 pt-4" style={{ borderTop: '1px solid var(--border)' }}>
        <div className="flex justify-between items-center text-xs">
          <span style={{ color: 'var(--text-muted)' }}>Celkem vyčerpáno</span>
          <span className="font-mono font-semibold">{formatCurrency(totalActual)} / {formatCurrency(totalPlanned)}</span>
        </div>
      </div>
    </div>
  );
}
