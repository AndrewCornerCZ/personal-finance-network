'use client';

import { Target, TrendingUp, Calendar, ChevronRight, Plus } from 'lucide-react';
import { formatCurrency, formatDate } from '@/lib/utils';
import { useState, useEffect } from 'react';

type Goal = {
  id: string;
  name: string;
  type: 'savings' | 'investment' | 'debt_payoff';
  targetAmount: number;
  currentAmount: number;
  deadline: string;
  riskProfile: 'low' | 'medium' | 'high';
  progressPercentage?: number;
  color?: string;
};

type Forecast = {
  goalId: string;
  goalName: string;
  currentAmount: number;
  targetAmount: number;
  deadline: string;
  currentMonthlySavings: number;
  estimatedCompletionDate: string;
  onTrack: boolean;
  requiredMonthlyAmount: number;
};

const RISK_LABELS = { low: 'Nízké', medium: 'Střední', high: 'Vysoké' };
const RISK_COLORS = { low: 'var(--success)', medium: 'var(--warning)', high: 'var(--danger)' };
const TYPE_LABELS = { savings: 'Spoření', investment: 'Investice', debt_payoff: 'Splácení' };

export default function GoalsPage() {
  const [selected, setSelected] = useState<string | null>(null);
  const [goals, setGoals] = useState<Goal[]>([]);
  const [forecasts, setForecasts] = useState<Record<string, Forecast>>({});
 
  useEffect(() => {
    (async () => {
      try {
        const res = await fetch('/api/goals');
        const json = await res.json();
        setGoals(json.data || []);
      } catch {
        setGoals([]);
      }
    })();
  }, []);

  const ensureForecast = async (id: string) => {
    if (forecasts[id]) return;
    try {
      const res = await fetch(`/api/goals/${id}/forecast`);
      const json = await res.json();
      setForecasts((prev) => ({ ...prev, [id]: json.data as Forecast }));
    } catch {
      // ignore
    }
  };

  return (
    <div className="space-y-8 animate-in">
      <div className="flex items-end justify-between">
        <div>
          <div className="text-xs font-mono mb-1" style={{ color: 'var(--accent)', letterSpacing: '0.1em' }}>CÍLE & INVESTICE</div>
          <h1 className="text-3xl font-bold" style={{ fontFamily: 'var(--font-display)' }}>Finanční cíle</h1>
        </div>
        <button className="btn btn-primary">
          <Plus size={14} /> Nový cíl
        </button>
      </div>

      {/* Summary */}
      <div className="grid grid-cols-3 gap-4">
        <div className="card">
          <div className="text-xs mb-2" style={{ color: 'var(--text-muted)' }}>Celkově naspořeno</div>
          <div className="text-2xl font-bold num-display" style={{ color: 'var(--success)' }}>
            {formatCurrency(goals.reduce((s, g) => s + g.currentAmount, 0))}
          </div>
        </div>
        <div className="card">
          <div className="text-xs mb-2" style={{ color: 'var(--text-muted)' }}>Celkový cíl</div>
          <div className="text-2xl font-bold num-display" style={{ color: 'var(--text-primary)' }}>
            {formatCurrency(goals.reduce((s, g) => s + g.targetAmount, 0))}
          </div>
        </div>
        <div className="card">
          <div className="text-xs mb-2" style={{ color: 'var(--text-muted)' }}>Na cestě (on-track)</div>
          <div className="text-2xl font-bold num-display" style={{ color: 'var(--accent)' }}>
            {/* forecast info by default neznáme, tak jen počet cílů */}
            {goals.length}
          </div>
        </div>
      </div>

      {/* Goal cards */}
      <div className="space-y-4">
        {goals.map((goal) => {
          const pct = Math.min(100, Math.round((goal.currentAmount / goal.targetAmount) * 100));
          const remaining = goal.targetAmount - goal.currentAmount;
          const isSelected = selected === goal.id;

          const color = goal.color || '#6c63ff';
          const forecast = forecasts[goal.id];

          return (
            <div key={goal.id} className="card cursor-pointer"
              onClick={async () => {
                const next = isSelected ? null : goal.id;
                setSelected(next);
                if (next) await ensureForecast(next);
              }}
              style={{ transition: 'all 0.2s', boxShadow: isSelected ? `0 0 0 1px ${color}44, 0 8px 32px rgba(0,0,0,0.4)` : undefined }}>
              <div className="flex items-start gap-4">
                  <div className="w-12 h-12 rounded-xl flex items-center justify-center flex-shrink-0"
                  style={{ background: `${color}18` }}>
                  <Target size={20} style={{ color }} />
                </div>
                <div className="flex-1">
                  <div className="flex items-center justify-between mb-1">
                    <div className="flex items-center gap-2">
                      <h3 className="font-semibold" style={{ fontFamily: 'var(--font-display)', color: 'var(--text-primary)' }}>
                        {goal.name}
                      </h3>
                      <span className="badge" style={{
                        background: `${RISK_COLORS[goal.riskProfile as keyof typeof RISK_COLORS]}18`,
                        color: RISK_COLORS[goal.riskProfile as keyof typeof RISK_COLORS],
                        fontSize: '0.65rem',
                      }}>
                        Riziko: {RISK_LABELS[goal.riskProfile as keyof typeof RISK_LABELS]}
                      </span>
                      <span className="badge badge-muted" style={{ fontSize: '0.65rem' }}>
                        {TYPE_LABELS[goal.type as keyof typeof TYPE_LABELS]}
                      </span>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="text-2xl font-bold num-display" style={{ color: goal.color }}>{pct}%</span>
                      <ChevronRight size={16} style={{
                        color: 'var(--text-muted)',
                        transform: isSelected ? 'rotate(90deg)' : undefined,
                        transition: 'transform 0.2s',
                      }} />
                    </div>
                  </div>

                  <div className="progress-bar mb-3">
                    <div className="progress-fill" style={{ width: `${pct}%`, background: goal.color }} />
                  </div>

                  <div className="flex items-center justify-between text-xs">
                    <div className="flex items-center gap-4" style={{ color: 'var(--text-muted)' }}>
                      <span>Naspořeno: <span className="font-mono" style={{ color: 'var(--text-primary)' }}>{formatCurrency(goal.currentAmount)}</span></span>
                      <span>Cíl: <span className="font-mono">{formatCurrency(goal.targetAmount)}</span></span>
                      <span>Zbývá: <span className="font-mono">{formatCurrency(remaining)}</span></span>
                    </div>
                    <div className="flex items-center gap-1.5" style={{ color: 'var(--text-muted)' }}>
                      <Calendar size={12} />
                      <span>{formatDate(goal.deadline)}</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Forecast detail */}
              {isSelected && forecast && (
  <div className="mt-4 pt-4" style={{ borderTop: '1px solid var(--border)' }}>
    <div className="grid grid-cols-3 gap-4">
      
      <div className="p-3 rounded-xl" style={{ background: 'var(--bg-secondary)' }}>
        <div className="text-xs mb-1" style={{ color: 'var(--text-muted)' }}>
          Odhadované dokončení
        </div>
        <div
          className="font-semibold text-sm"
          style={{ color: forecast.onTrack ? 'var(--success)' : 'var(--danger)' }}
        >
          {formatDate(forecast.estimatedCompletionDate)}
        </div>
        <div className="text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>
          {forecast.onTrack ? '✓ Na správné cestě' : '⚠ Zpoždění'}
        </div>
      </div>

      <div className="p-3 rounded-xl" style={{ background: 'var(--bg-secondary)' }}>
        <div className="text-xs mb-1" style={{ color: 'var(--text-muted)' }}>
          Aktuální měsíční úspory
        </div>
        <div className="font-semibold text-sm font-mono">
          {formatCurrency(forecast.currentMonthlySavings)}
        </div>
      </div>

      <div className="p-3 rounded-xl" style={{ background: 'var(--bg-secondary)' }}>
        <div className="text-xs mb-1" style={{ color: 'var(--text-muted)' }}>
          Potřebné / měsíc
        </div>
        <div className="font-semibold text-sm font-mono" style={{ color: 'var(--accent)' }}>
          {formatCurrency(forecast.requiredMonthlyAmount)}
        </div>
      </div>

    </div>
  </div>
)}
            
            </div>
          );
        })}
      </div>
    </div>
  );
}
