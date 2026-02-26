'use client';

import { formatCurrency } from '@/lib/utils';

import { useEffect, useState } from 'react';

type Item = {
  category: string;
  color: string;
  planned: number;
  actual: number;
  remaining: number;
  percentageUsed: number;
};

async function loadBudget(month: string): Promise<Item[]> {
  const baseUrl = typeof window === 'undefined' ? process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000' : '';
  const id = `budget-${month}`;
  const url = baseUrl ? `${baseUrl}/api/budgets/${id}/vs-actual` : `/api/budgets/${id}/vs-actual`;
  const res = await fetch(url);
  if (!res.ok) return [];
  const json = await res.json();
  return json.data || [];
}

export default function BudgetPage() {
  const month = new Date().toISOString().slice(0, 7);
  const [items, setItems] = useState<Item[]>([]);

  useEffect(() => {
    loadBudget(month).then(setItems).catch(() => setItems([]));
  }, [month]);

  const totalPlanned = items.reduce((s, b) => s + b.planned, 0);
  const totalActual = items.reduce((s, b) => s + b.actual, 0);
  const adherence = totalPlanned > 0 ? Math.min(100, Math.round((totalActual / totalPlanned) * 100)) : 0;

  return (
    <div className="space-y-8 animate-in">
      <div>
        <div className="text-xs font-mono mb-1" style={{ color: 'var(--accent)', letterSpacing: '0.1em' }}>
          {new Intl.DateTimeFormat('cs-CZ', { month: 'long', year: 'numeric' }).format(new Date()).toUpperCase()}
        </div>
        <h1 className="text-3xl font-bold" style={{ fontFamily: 'var(--font-display)' }}>Rozpočet</h1>
        <p className="text-sm mt-1" style={{ color: 'var(--text-secondary)' }}>Plán vs. skutečnost</p>
      </div>

      {/* Summary */}
      <div className="card card-glow">
        <div className="flex items-center justify-between mb-4">
          <div>
            <div className="text-xs mb-1" style={{ color: 'var(--text-muted)' }}>Celkové plnění rozpočtu</div>
            <div className="text-4xl font-bold num-display" style={{ color: adherence > 100 ? 'var(--danger)' : 'var(--accent)' }}>
              {adherence}%
            </div>
          </div>
          <div className="grid grid-cols-2 gap-6 text-right">
            <div>
              <div className="text-xs mb-1" style={{ color: 'var(--text-muted)' }}>Naplánováno</div>
              <div className="font-mono font-semibold">{formatCurrency(totalPlanned)}</div>
            </div>
            <div>
              <div className="text-xs mb-1" style={{ color: 'var(--text-muted)' }}>Skutečnost</div>
              <div className="font-mono font-semibold" style={{ color: totalActual > totalPlanned ? 'var(--danger)' : 'var(--success)' }}>
                {formatCurrency(totalActual)}
              </div>
            </div>
          </div>
        </div>
        <div className="progress-bar" style={{ height: 10 }}>
          <div className="progress-fill" style={{
            width: `${Math.min(100, adherence)}%`,
            background: adherence > 120 ? 'var(--danger)' : adherence > 90 ? 'var(--warning)' : 'var(--accent)',
          }} />
        </div>
        {totalActual > totalPlanned && (
          <div className="text-xs mt-2" style={{ color: 'var(--danger)' }}>
            ⚠ Překročeno o {formatCurrency(totalActual - totalPlanned)} (anomálie v kategorii Nákupy)
          </div>
        )}
      </div>

      {/* Category breakdown */}
      <div className="card">
        <h2 className="font-semibold mb-5" style={{ fontFamily: 'var(--font-display)' }}>
          Kategorie – plán vs. skutečnost
        </h2>
        <div className="space-y-5">
          {items.map((item) => {
            const pct = item.planned > 0 ? Math.round((item.actual / item.planned) * 100) : 0;
            const over = item.actual > item.planned;
            const remaining = item.planned - item.actual;
            return (
              <div key={item.category}>
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-2">
                    <div className="w-3 h-3 rounded-full" style={{ background: item.color }} />
                    <span className="text-sm font-medium" style={{ color: 'var(--text-primary)' }}>{item.category}</span>
                  </div>
                  <div className="flex items-center gap-4 text-xs">
                    <span style={{ color: 'var(--text-muted)' }}>
                      {formatCurrency(item.actual)} / {formatCurrency(item.planned)}
                    </span>
                    <span className={`badge ${over ? 'badge-danger' : pct > 80 ? 'badge-warning' : 'badge-success'}`}>
                      {pct}%
                    </span>
                    <span className="font-mono w-24 text-right" style={{ color: over ? 'var(--danger)' : 'var(--success)' }}>
                      {over ? `−${formatCurrency(-remaining)}` : `+${formatCurrency(remaining)}`}
                    </span>
                  </div>
                </div>
                <div className="progress-bar">
                  <div className="progress-fill" style={{
                    width: `${Math.min(100, pct)}%`,
                    background: over ? 'var(--danger)' : pct > 80 ? 'var(--warning)' : item.color,
                  }} />
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
