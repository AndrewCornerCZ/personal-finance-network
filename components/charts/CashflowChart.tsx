'use client';

import { useEffect, useState } from 'react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';
import { formatCurrency, formatMonthYear } from '@/lib/utils';

type Point = { month: string; income: number; expenses: number };

const CustomTooltip = ({ active, payload, label }: Record<string, unknown>) => {
  if (active && Array.isArray(payload) && payload.length) {
    return (
      <div className="card p-3" style={{ minWidth: 180 }}>
        <div className="text-xs font-mono mb-2" style={{ color: 'var(--text-muted)' }}>{label as string}</div>
        {(payload as Array<{ color: string; name: string; value: number }>).map((entry, i) => (
          <div key={i} className="flex items-center justify-between gap-4 text-sm">
            <div className="flex items-center gap-2">
              <div className="w-2 h-2 rounded-full" style={{ background: entry.color }} />
              <span style={{ color: 'var(--text-secondary)' }}>{entry.name}</span>
            </div>
            <span className="font-mono font-medium">{formatCurrency(entry.value)}</span>
          </div>
        ))}
      </div>
    );
  }
  return null;
};

export function CashflowChart() {
  const [data, setData] = useState<Point[]>([]);
  const [loading, setLoading] = useState(true);  // ← správně zde uvnitř komponenty

  useEffect(() => {
    const fetchTrend = async () => {
      try {
        const res = await fetch('/api/analytics/cashflow-trend?months=5');
        if (!res.ok) throw new Error('API error');
        const json = await res.json();
        const points = (json.data || []) as Array<{
          month: string;
          income: number;
          expenses: number;
        }>;
        setData(
          points.map((m) => ({
            month: formatMonthYear(m.month),
            income: m.income,
            expenses: m.expenses,
          })),
        );
      } catch {
        setData([]);
      } finally {
        setLoading(false);
      }
    };
    fetchTrend();
  }, []);


  if (loading) {
    return (
      <div style={{ height: 220, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <div className="shimmer" style={{ width: '100%', height: 180, borderRadius: 8 }} />
      </div>
    );
  }

  if (data.length === 0) {
    return (
      <div style={{ height: 220, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <p className="text-xs" style={{ color: 'var(--text-muted)' }}>Žádná data k zobrazení</p>
      </div>
    );
  }

  return (
    <ResponsiveContainer width="100%" height={220}>
      <BarChart data={data} barGap={4}>
        <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.04)" vertical={false} />
        <XAxis
          dataKey="month"
          tick={{ fill: 'var(--text-muted)', fontSize: 12, fontFamily: 'var(--font-mono)' }}
          axisLine={false}
          tickLine={false}
        />
        <YAxis
          tick={{ fill: 'var(--text-muted)', fontSize: 11, fontFamily: 'var(--font-mono)' }}
          axisLine={false}
          tickLine={false}
          tickFormatter={(v) => `${(v / 1000).toFixed(0)}k`}
        />
        <Tooltip content={<CustomTooltip />} cursor={{ fill: 'rgba(255,255,255,0.03)' }} />
        <Bar dataKey="income" name="Příjmy" fill="#00d4aa" radius={[4, 4, 0, 0]} maxBarSize={40} />
        <Bar dataKey="expenses" name="Výdaje" fill="#6c63ff" radius={[4, 4, 0, 0]} maxBarSize={40} />
      </BarChart>
    </ResponsiveContainer>
  );
}