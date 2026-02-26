'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Target, ArrowRight } from 'lucide-react';
import { formatCurrency } from '@/lib/utils';

type Goal = {
  id: string;
  name: string;
  type: string;
  targetAmount: number;
  currentAmount: number;
  deadline: string;
  riskProfile?: string;
  color?: string;
  progressPercentage?: number;
};

export function GoalCards() {
  const [goals, setGoals] = useState<Goal[]>([]);

  useEffect(() => {
    (async () => {
      try {
        const res = await fetch('/api/goals');
        if (res.ok) {
          const json = await res.json();
          setGoals((json.data || []) as Goal[]);
        }
      } catch {
        setGoals([]);
      }
    })();
  }, []);
  return (
    <div className="card h-full">
      <div className="flex items-center justify-between mb-5">
        <div>
          <h2 className="font-semibold text-base" style={{ fontFamily: 'var(--font-display)' }}>
            Cíle a úspory
          </h2>
          <p className="text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>{goals.length} aktivní{goals.length === 1 ? ' cíl' : goals.length >= 2 && goals.length <= 4 ? ' cíle' : 'ch cílů'}</p>
        </div>
        <Link href="/goals" className="btn btn-ghost" style={{ fontSize: '0.75rem', padding: '0.375rem 0.75rem' }}>
          Vše <ArrowRight size={12} />
        </Link>
      </div>

      <div className="space-y-4">
         {goals.map((goal) => {
          const pct = Math.min(100, Math.round((goal.currentAmount / goal.targetAmount) * 100));
          const daysLeft = Math.ceil((new Date(goal.deadline).getTime() - Date.now()) / (1000 * 60 * 60 * 24));
          const color = goal.color || '#6c63ff';
          return (
            <div key={goal.id} className="p-3 rounded-xl" style={{ background: 'var(--bg-secondary)' }}>
              <div className="flex items-start justify-between mb-2">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-lg flex items-center justify-center"
                    style={{ background: `${color}18` }}>
                    <Target size={14} style={{ color }} />
                  </div>
                  <div>
                    <div className="text-sm font-medium" style={{ color: 'var(--text-primary)' }}>{goal.name}</div>
                    <div className="text-xs" style={{ color: 'var(--text-muted)' }}>
                      {daysLeft > 0 ? `${daysLeft} dní` : 'Dokončeno'}
                    </div>
                  </div>
                </div>
                <span className="text-xs font-mono font-bold" style={{ color }}>{pct}%</span>
              </div>
              <div className="progress-bar mb-1.5">
                <div className="progress-fill" style={{ width: `${pct}%`, background: color }} />
              </div>
              <div className="flex items-center justify-between text-xs" style={{ color: 'var(--text-muted)' }}>
                <div>
                  Naspořeno: <span className="font-mono" style={{ color: 'var(--text-primary)' }}>{formatCurrency(goal.currentAmount)}</span>
                </div>
                <div>
                  Cíl: <span className="font-mono">{formatCurrency(goal.targetAmount)}</span>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
