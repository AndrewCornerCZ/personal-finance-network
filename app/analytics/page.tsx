'use client';

import { useEffect, useState } from 'react';
import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer } from 'recharts';
import { AlertTriangle, TrendingUp, TrendingDown, Minus } from 'lucide-react';
import { formatCurrency } from '@/lib/utils';

type Spending = { category: string; color: string; thisMonth: number; lastMonth: number; trend: 'up' | 'down' | 'stable'; trendPercent: number };
type Anomaly = {
  transactionId: string;
  date: string;
  amount: number;
  merchant: string;
  category: string;
  anomalyScore: number;
  reason: string;
  location?: string;
  timePattern?: string;
  recommendation: string;
};

const TrendIcon = ({ trend }: { trend: string }) => {
  if (trend === 'up') return <TrendingUp size={14} style={{ color: 'var(--danger)' }} />;
  if (trend === 'down') return <TrendingDown size={14} style={{ color: 'var(--success)' }} />;
  return <Minus size={14} style={{ color: 'var(--text-muted)' }} />;
};

export default function AnalyticsPage() {
  const [spending, setSpending] = useState<Spending[]>([]);
  const [anomalies, setAnomalies] = useState<Anomaly[]>([]);

  useEffect(() => {
    const load = async () => {
      try {
        const month = new Date().toISOString().slice(0, 7);
        const [spRes, anRes] = await Promise.all([
          fetch(`/api/analytics/spending-by-category?month=${month}&months=3`),
          fetch('/api/analytics/anomalies?threshold=0.7'),
        ]);
        if (spRes.ok) {
          const spJson = await spRes.json();
          setSpending(spJson.data || []);
        }
        if (anRes.ok) {
          const anJson = await anRes.json();
          setAnomalies((anJson.data?.anomalies || []) as Anomaly[]);
        }
      } catch {
        setSpending([]);
        setAnomalies([]);
      }
    };
    load();
  }, []);

  const pieData = spending.map((s) => ({ name: s.category, value: s.thisMonth, color: s.color }));
  const total = pieData.reduce((s, d) => s + d.value, 0);

  return (
    <div className="space-y-8 animate-in">
      <div>
        <div className="text-xs font-mono mb-1" style={{ color: 'var(--accent)', letterSpacing: '0.1em' }}>
          {new Intl.DateTimeFormat('cs-CZ', { month: 'long', year: 'numeric' }).format(new Date()).toUpperCase()}
        </div>
        <h1 className="text-3xl font-bold" style={{ fontFamily: 'var(--font-display)' }}>Analýzy</h1>
        <p className="text-sm mt-1" style={{ color: 'var(--text-secondary)' }}>
          Výdaje, anomálie a vzory ve tvých financích
        </p>
      </div>

      {/* Spending breakdown */}
      <div className="grid grid-cols-2 gap-6">
        <div className="card">
          <h2 className="font-semibold mb-4" style={{ fontFamily: 'var(--font-display)' }}>
            Výdaje dle kategorie
          </h2>
          <ResponsiveContainer width="100%" height={280}>
            <PieChart>
              <Pie data={pieData} cx="50%" cy="50%" innerRadius={70} outerRadius={110} dataKey="value" stroke="none">
                {pieData.map((entry, index) => (
                  <Cell key={index} fill={entry.color} />
                ))}
              </Pie>
              <Tooltip
                formatter={(value: number) => [formatCurrency(value), '']}
                contentStyle={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 12, fontSize: 12 }}
                labelStyle={{ color: 'var(--text-primary)' }}
              />
            </PieChart>
          </ResponsiveContainer>
          <div className="grid grid-cols-2 gap-2 mt-2">
            {pieData.map((d) => (
              <div key={d.name} className="flex items-center gap-2 text-xs">
                <div className="w-2.5 h-2.5 rounded-full flex-shrink-0" style={{ background: d.color }} />
                <span className="truncate" style={{ color: 'var(--text-secondary)' }}>{d.name}</span>
                <span className="font-mono ml-auto" style={{ color: 'var(--text-muted)' }}>
                  {((d.value / total) * 100).toFixed(0)}%
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Trends */}
        <div className="card">
          <h2 className="font-semibold mb-4" style={{ fontFamily: 'var(--font-display)' }}>
            Trendy výdajů
          </h2>
          <div className="space-y-3">
            {spending.map((item) => (
              <div key={item.category} className="p-3 rounded-xl" style={{ background: 'var(--bg-secondary)' }}>
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-2">
                    <div className="w-2.5 h-2.5 rounded-full" style={{ background: item.color }} />
                    <span className="text-sm font-medium" style={{ color: 'var(--text-primary)' }}>
                      {item.category}
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <TrendIcon trend={item.trend} />
                    <span className="text-xs font-mono"
                      style={{ color: item.trend === 'up' ? 'var(--danger)' : item.trend === 'down' ? 'var(--success)' : 'var(--text-muted)' }}>
                      {item.trendPercent > 0 ? '+' : ''}{item.trendPercent}%
                    </span>
                  </div>
                </div>
                <div className="flex justify-between text-xs" style={{ color: 'var(--text-muted)' }}>
                  <span>
                    Tento měsíc:{' '}
                    <span className="font-mono" style={{ color: 'var(--text-primary)' }}>
                      {formatCurrency(item.thisMonth)}
                    </span>
                  </span>
                  <span>
                    Minulý:{' '}
                    <span className="font-mono">{formatCurrency(item.lastMonth)}</span>
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Anomalies */}
      <div className="card">
        <div className="flex items-center gap-3 mb-5">
          <div className="w-9 h-9 rounded-xl flex items-center justify-center"
            style={{ background: 'rgba(239,68,68,0.12)' }}>
            <AlertTriangle size={16} style={{ color: 'var(--danger)' }} />
          </div>
          <div>
            <h2 className="font-semibold" style={{ fontFamily: 'var(--font-display)' }}>
              Detekce anomálií
            </h2>
            <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
              {anomalies.length} podezřelá transakce nalezena
            </p>
          </div>
        </div>

        {anomalies.map((anomaly) => (
          <div key={anomaly.transactionId} className="rounded-xl p-4"
            style={{ background: 'rgba(239,68,68,0.06)', border: '1px solid rgba(239,68,68,0.15)' }}>
            <div className="flex items-start justify-between mb-3">
              <div>
                <div className="font-semibold" style={{ color: 'var(--danger)' }}>
                  {anomaly.merchant}
                </div>
                <div className="text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>
                  {anomaly.date} · {anomaly.category}
                </div>
              </div>
              <div className="text-right">
                <div className="text-xl font-mono font-bold" style={{ color: 'var(--danger)' }}>
                  {formatCurrency(anomaly.amount)}
                </div>
                <div className="text-xs font-mono" style={{ color: 'var(--text-muted)' }}>
                  Skóre: {(anomaly.anomalyScore * 100).toFixed(0)}%
                </div>
              </div>
            </div>
            <div className="space-y-1.5 text-sm">
              <div className="flex gap-2">
                <span style={{ color: 'var(--text-muted)' }}>📊</span>
                <span style={{ color: 'var(--text-secondary)' }}>{anomaly.reason}</span>
              </div>
              {anomaly.location && (
                <div className="flex gap-2">
                  <span style={{ color: 'var(--text-muted)' }}>📍</span>
                  <span style={{ color: 'var(--text-secondary)' }}>{anomaly.location} (obvykle nakupuješ v ČR)</span>
                </div>
              )}
              {anomaly.timePattern && (
                <div className="flex gap-2">
                  <span style={{ color: 'var(--text-muted)' }}>🕐</span>
                  <span style={{ color: 'var(--text-secondary)' }}>{anomaly.timePattern}</span>
                </div>
              )}
            </div>
            <div className="mt-3 pt-3" style={{ borderTop: '1px solid rgba(239,68,68,0.15)' }}>
              <span className="text-sm font-medium" style={{ color: 'var(--danger)' }}>
                ⚠ {anomaly.recommendation}
              </span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
