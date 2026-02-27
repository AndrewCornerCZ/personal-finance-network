'use client';

import { Target, TrendingUp, Calendar, ChevronRight, Plus, X, DollarSign, Wallet } from 'lucide-react';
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

type Account = {
  id: string;
  name: string;
  balance: number;
  bank: string;
};

const GOAL_COLORS: Record<string, string> = {
  savings: '#00d4aa',
  investment: '#6c63ff',
  debt_payoff: '#ef4444',
};

const RISK_LABELS = { low: 'Nízké', medium: 'Střední', high: 'Vysoké' };
const RISK_COLORS = { low: 'var(--success)', medium: 'var(--warning)', high: 'var(--danger)' };
const PRIORITY_LABELS = { low: 'Nízká', medium: 'Střední', high: 'Vysoká' };
const TYPE_LABELS = { savings: 'Spoření', investment: 'Investice', debt_payoff: 'Splácení' };

// ── Modál pro přidání cíle ────────────────────────────────────────────────────
function AddGoalModal({ onClose, onCreated }: { onClose: () => void; onCreated: () => void }) {
  const [form, setForm] = useState({
    name: '',
    type: 'savings',
    targetAmount: '',
    currentAmount: '',
    deadline: '',
    riskProfile: 'medium',
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async () => {
    if (!form.name || !form.targetAmount || !form.deadline) {
      setError('Vyplň prosím název, cílovou částku a datum.');
      return;
    }
    setLoading(true);
    setError('');
    try {
      const res = await fetch('/api/goals', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...form,
          targetAmount: parseFloat(form.targetAmount),
          currentAmount: parseFloat(form.currentAmount || '0'),
        }),
      });
      if (!res.ok) throw new Error('Chyba při ukládání');
      onCreated();
      onClose();
    } catch {
      setError('Nepodařilo se uložit cíl. Zkus to znovu.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ background: 'rgba(0,0,0,0.7)', backdropFilter: 'blur(4px)' }}
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div className="card w-full max-w-md" style={{ background: 'var(--bg-card)', border: '1px solid var(--border)' }}>
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <div>
            <h2 className="font-semibold text-lg" style={{ fontFamily: 'var(--font-display)' }}>Nový finanční cíl</h2>
            <p className="text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>Nastav si cíl a sleduj pokrok</p>
          </div>
          <button onClick={onClose} className="btn btn-ghost" style={{ padding: '0.4rem' }}>
            <X size={16} />
          </button>
        </div>

        <div className="space-y-4">
          {/* Název */}
          <div>
            <label className="text-xs font-medium mb-1.5 block" style={{ color: 'var(--text-secondary)' }}>
              Název cíle
            </label>
            <input
              className="w-full px-3 py-2 rounded-xl text-sm"
              style={{ background: 'var(--bg-secondary)', border: '1px solid var(--border)', color: 'var(--text-primary)', outline: 'none' }}
              placeholder="např. Dovolená Japonsko"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
            />
          </div>

          {/* Typ */}
          <div>
            <label className="text-xs font-medium mb-1.5 block" style={{ color: 'var(--text-secondary)' }}>Typ cíle</label>
            <div className="grid grid-cols-3 gap-2">
              {(['savings', 'investment', 'debt_payoff'] as const).map((type) => (
                <button
                  key={type}
                  onClick={() => setForm({ ...form, type })}
                  className="py-2 px-3 rounded-xl text-xs font-medium transition-all"
                  style={{
                    background: form.type === type ? `${GOAL_COLORS[type]}22` : 'var(--bg-secondary)',
                    border: `1px solid ${form.type === type ? GOAL_COLORS[type] : 'var(--border)'}`,
                    color: form.type === type ? GOAL_COLORS[type] : 'var(--text-muted)',
                  }}
                >
                  {TYPE_LABELS[type]}
                </button>
              ))}
            </div>
          </div>

          {/* Částky */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-medium mb-1.5 block" style={{ color: 'var(--text-secondary)' }}>
                Cílová částka (Kč)
              </label>
              <input
                type="number"
                className="w-full px-3 py-2 rounded-xl text-sm font-mono"
                style={{ background: 'var(--bg-secondary)', border: '1px solid var(--border)', color: 'var(--text-primary)', outline: 'none' }}
                placeholder="80 000"
                value={form.targetAmount}
                onChange={(e) => setForm({ ...form, targetAmount: e.target.value })}
              />
            </div>
            <div>
              <label className="text-xs font-medium mb-1.5 block" style={{ color: 'var(--text-secondary)' }}>
                Již naspořeno (Kč)
              </label>
              <input
                type="number"
                className="w-full px-3 py-2 rounded-xl text-sm font-mono"
                style={{ background: 'var(--bg-secondary)', border: '1px solid var(--border)', color: 'var(--text-primary)', outline: 'none' }}
                placeholder="0"
                value={form.currentAmount}
                onChange={(e) => setForm({ ...form, currentAmount: e.target.value })}
              />
            </div>
          </div>

          {/* Datum */}
          <div>
            <label className="text-xs font-medium mb-1.5 block" style={{ color: 'var(--text-secondary)' }}>Datum splnění</label>
            <input
              type="date"
              className="w-full px-3 py-2 rounded-xl text-sm"
              style={{ background: 'var(--bg-secondary)', border: '1px solid var(--border)', color: 'var(--text-primary)', outline: 'none' }}
              value={form.deadline}
              onChange={(e) => setForm({ ...form, deadline: e.target.value })}
            />
          </div>

          {/* Riziko */}
          <div>
<label className="text-xs font-medium mb-1.5 block" style={{ color: 'var(--text-secondary)' }}>
  {form.type === 'investment' ? 'Rizikový profil' : 'Důležitost'}
</label>            <div className="grid grid-cols-3 gap-2">
{(['low', 'medium', 'high'] as const).map((risk) => (
  <button
    key={risk}
    onClick={() => setForm({ ...form, riskProfile: risk })}
    className="py-2 rounded-xl text-xs font-medium"
    style={{
      background: form.riskProfile === risk ? `${RISK_COLORS[risk]}22` : 'var(--bg-secondary)',
      border: `1px solid ${form.riskProfile === risk ? RISK_COLORS[risk] : 'var(--border)'}`,
      color: form.riskProfile === risk ? RISK_COLORS[risk] : 'var(--text-muted)',
    }}
  >
    {form.type === 'investment' ? RISK_LABELS[risk] : PRIORITY_LABELS[risk]}
  </button>
))}
            </div>
          </div>

          {error && (
            <p className="text-xs px-3 py-2 rounded-xl" style={{ background: 'rgba(239,68,68,0.1)', color: 'var(--danger)' }}>
              {error}
            </p>
          )}

          <div className="flex gap-3 pt-2">
            <button onClick={onClose} className="btn btn-ghost flex-1">Zrušit</button>
            <button
              onClick={handleSubmit}
              disabled={loading}
              className="btn btn-primary flex-1"
              style={{ opacity: loading ? 0.6 : 1 }}
            >
              {loading ? 'Ukládám...' : 'Vytvořit cíl'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

// ── Modál pro investování ─────────────────────────────────────────────────────
function InvestModal({
  goal,
  accounts,
  onClose,
  onSuccess,
}: {
  goal: Goal;
  accounts: Account[];
  onClose: () => void;
  onSuccess: () => void;
}) {
  const [amount, setAmount] = useState('');
  const [accountId, setAccountId] = useState(accounts[0]?.id || '');
  const [note, setNote] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [done, setDone] = useState(false);

  const selectedAccount = accounts.find((a) => a.id === accountId);
  const parsedAmount = parseFloat(amount) || 0;
  const remaining = goal.targetAmount - goal.currentAmount;

  const handleSubmit = async () => {
    if (!parsedAmount || parsedAmount <= 0) {
      setError('Zadej platnou částku.');
      return;
    }
    if (selectedAccount && parsedAmount > selectedAccount.balance) {
      setError('Nedostatek prostředků na účtu.');
      return;
    }
    setLoading(true);
    setError('');
    try {
      const today = new Date().toISOString().slice(0, 10);
      const res = await fetch('/api/transactions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          date: today,
          amount: parsedAmount,
          description: note || `Investice – ${goal.name}`,
          type: 'transfer',
          status: 'completed',
          accountId,
          goalId: goal.id,
        }),
      });
      if (!res.ok) throw new Error('Chyba při ukládání transakce');

      // Aktualizuj currentAmount na cíli
      await fetch(`/api/goals/${goal.id}/contribute`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ amount: parsedAmount }),
      });

      setDone(true);
      setTimeout(() => {
        onSuccess();
        onClose();
      }, 1800);
    } catch {
      setError('Nepodařilo se uložit transakci. Zkus to znovu.');
    } finally {
      setLoading(false);
    }
  };

  const color = GOAL_COLORS[goal.type] || '#6c63ff';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ background: 'rgba(0,0,0,0.7)', backdropFilter: 'blur(4px)' }}
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div className="card w-full max-w-sm" style={{ background: 'var(--bg-card)', border: `1px solid ${color}44` }}>
        {done ? (
          <div className="py-8 text-center">
            <div className="text-5xl mb-4">✅</div>
            <div className="font-semibold text-lg" style={{ color: 'var(--success)' }}>Investice uložena!</div>
            <div className="text-sm mt-1" style={{ color: 'var(--text-muted)' }}>
              {formatCurrency(parsedAmount)} připsáno na cíl <strong>{goal.name}</strong>
            </div>
          </div>
        ) : (
          <>
            {/* Header */}
            <div className="flex items-center justify-between mb-5">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl flex items-center justify-center" style={{ background: `${color}18` }}>
                  <TrendingUp size={18} style={{ color }} />
                </div>
                <div>
                  <h2 className="font-semibold" style={{ fontFamily: 'var(--font-display)' }}>Investovat</h2>
                  <p className="text-xs" style={{ color: 'var(--text-muted)' }}>{goal.name}</p>
                </div>
              </div>
              <button onClick={onClose} className="btn btn-ghost" style={{ padding: '0.4rem' }}>
                <X size={16} />
              </button>
            </div>

            {/* Progress info */}
            <div className="p-3 rounded-xl mb-4" style={{ background: 'var(--bg-secondary)' }}>
              <div className="flex justify-between text-xs mb-2" style={{ color: 'var(--text-muted)' }}>
                <span>Naspořeno</span>
                <span>Zbývá <span className="font-mono" style={{ color }}>{formatCurrency(remaining)}</span></span>
              </div>
              <div className="progress-bar">
                <div
                  className="progress-fill"
                  style={{
                    width: `${Math.min(100, Math.round((goal.currentAmount / goal.targetAmount) * 100))}%`,
                    background: color,
                  }}
                />
              </div>
              <div className="flex justify-between text-xs mt-1 font-mono">
                <span style={{ color }}>{formatCurrency(goal.currentAmount)}</span>
                <span style={{ color: 'var(--text-muted)' }}>{formatCurrency(goal.targetAmount)}</span>
              </div>
            </div>

            <div className="space-y-4">
              {/* Částka */}
              <div>
                <label className="text-xs font-medium mb-1.5 block" style={{ color: 'var(--text-secondary)' }}>
                  Částka (Kč)
                </label>
                <div className="relative">
                  <input
                    type="number"
                    className="w-full px-3 py-2.5 rounded-xl text-sm font-mono"
                    style={{ background: 'var(--bg-secondary)', border: `1px solid ${parsedAmount > 0 ? color : 'var(--border)'}`, color: 'var(--text-primary)', outline: 'none' }}
                    placeholder="5 000"
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    autoFocus
                  />
                  {parsedAmount > 0 && (
                    <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs" style={{ color: 'var(--text-muted)' }}>
                      → {Math.min(100, Math.round(((goal.currentAmount + parsedAmount) / goal.targetAmount) * 100))}%
                    </span>
                  )}
                </div>
                {/* Quick amounts */}
                <div className="flex gap-2 mt-2">
                  {[1000, 5000, 10000, Math.ceil(remaining)].filter((v, i, a) => a.indexOf(v) === i && v > 0).map((v) => (
                    <button
                      key={v}
                      onClick={() => setAmount(String(v))}
                      className="text-xs px-2 py-1 rounded-lg"
                      style={{ background: 'var(--bg-secondary)', border: '1px solid var(--border)', color: 'var(--text-muted)' }}
                    >
                      {v >= 1000 ? `${v / 1000}k` : v} Kč
                    </button>
                  ))}
                </div>
              </div>

              {/* Účet */}
              <div>
                <label className="text-xs font-medium mb-1.5 block" style={{ color: 'var(--text-secondary)' }}>
                  Z účtu
                </label>
                <select
                  className="w-full px-3 py-2 rounded-xl text-sm"
                  style={{ background: 'var(--bg-secondary)', border: '1px solid var(--border)', color: 'var(--text-primary)', outline: 'none' }}
                  value={accountId}
                  onChange={(e) => setAccountId(e.target.value)}
                >
                  {accounts.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.name} ({formatCurrency(a.balance)})
                    </option>
                  ))}
                </select>
              </div>

              {/* Poznámka */}
              <div>
                <label className="text-xs font-medium mb-1.5 block" style={{ color: 'var(--text-secondary)' }}>
                  Poznámka (volitelné)
                </label>
                <input
                  className="w-full px-3 py-2 rounded-xl text-sm"
                  style={{ background: 'var(--bg-secondary)', border: '1px solid var(--border)', color: 'var(--text-primary)', outline: 'none' }}
                  placeholder={`Investice – ${goal.name}`}
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                />
              </div>

              {error && (
                <p className="text-xs px-3 py-2 rounded-xl" style={{ background: 'rgba(239,68,68,0.1)', color: 'var(--danger)' }}>
                  {error}
                </p>
              )}

              <div className="flex gap-3 pt-1">
                <button onClick={onClose} className="btn btn-ghost flex-1">Zrušit</button>
                <button
                  onClick={handleSubmit}
                  disabled={loading || !parsedAmount}
                  className="btn btn-primary flex-1 gap-2"
                  style={{ opacity: loading || !parsedAmount ? 0.5 : 1, background: color, borderColor: color }}
                >
                  <DollarSign size={14} />
                  {loading ? 'Ukládám...' : `Investovat ${parsedAmount > 0 ? formatCurrency(parsedAmount) : ''}`}
                </button>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

// ── Hlavní stránka ────────────────────────────────────────────────────────────
export default function GoalsPage() {
  const [selected, setSelected] = useState<string | null>(null);
  const [goals, setGoals] = useState<Goal[]>([]);
  const [forecasts, setForecasts] = useState<Record<string, Forecast>>({});
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [showAddModal, setShowAddModal] = useState(false);
  const [investGoal, setInvestGoal] = useState<Goal | null>(null);

  const fetchGoals = async () => {
    try {
      const res = await fetch('/api/goals');
      const json = await res.json();
      setGoals(json.data || []);
    } catch {
      setGoals([]);
    }
  };

  const fetchAccounts = async () => {
    try {
      const res = await fetch('/api/accounts');
      const json = await res.json();
      setAccounts(json.data || []);
    } catch {
      setAccounts([]);
    }
  };

  useEffect(() => {
    fetchGoals();
    fetchAccounts();
  }, []);

  const ensureForecast = async (id: string) => {
    if (forecasts[id]) return;
    try {
      const res = await fetch(`/api/goals/${id}/forecast`);
      const json = await res.json();
      setForecasts((prev) => ({ ...prev, [id]: json.data as Forecast }));
    } catch { /* ignore */ }
  };

  const totalSaved = goals.reduce((s, g) => s + g.currentAmount, 0);
  const totalTarget = goals.reduce((s, g) => s + g.targetAmount, 0);
  const onTrackCount = goals.filter((g) => {
    const f = forecasts[g.id];
    return f ? f.onTrack : true;
  }).length;

  return (
    <div className="space-y-8 animate-in">
      {/* Header */}
      <div className="flex items-end justify-between">
        <div>
          <div className="text-xs font-mono mb-1" style={{ color: 'var(--accent)', letterSpacing: '0.1em' }}>
            CÍLE & INVESTICE
          </div>
          <h1 className="text-3xl font-bold" style={{ fontFamily: 'var(--font-display)' }}>Finanční cíle</h1>
          <p className="text-sm mt-1" style={{ color: 'var(--text-secondary)' }}>
            {goals.length} aktivních cílů · {formatCurrency(totalTarget - totalSaved)} zbývá do splnění
          </p>
        </div>
        <button className="btn btn-primary" onClick={() => setShowAddModal(true)}>
          <Plus size={14} /> Nový cíl
        </button>
      </div>

      {/* Summary cards */}
      <div className="grid grid-cols-3 gap-4">
        <div className="card">
          <div className="text-xs mb-2" style={{ color: 'var(--text-muted)' }}>Celkově naspořeno</div>
          <div className="text-2xl font-bold num-display" style={{ color: 'var(--success)' }}>
            {formatCurrency(totalSaved)}
          </div>
          <div className="text-xs mt-1" style={{ color: 'var(--text-muted)' }}>
            z {formatCurrency(totalTarget)} celkem
          </div>
        </div>
        <div className="card">
          <div className="text-xs mb-2" style={{ color: 'var(--text-muted)' }}>Celkový pokrok</div>
          <div className="text-2xl font-bold num-display" style={{ color: 'var(--accent)' }}>
            {totalTarget > 0 ? Math.round((totalSaved / totalTarget) * 100) : 0}%
          </div>
          <div className="progress-bar mt-2">
            <div className="progress-fill" style={{ width: `${totalTarget > 0 ? Math.round((totalSaved / totalTarget) * 100) : 0}%` }} />
          </div>
        </div>
        <div className="card">
          <div className="text-xs mb-2" style={{ color: 'var(--text-muted)' }}>Na správné cestě</div>
          <div className="text-2xl font-bold num-display" style={{ color: 'var(--accent)' }}>
            {onTrackCount} / {goals.length}
          </div>
          <div className="text-xs mt-1" style={{ color: 'var(--text-muted)' }}>cílů v plánu</div>
        </div>
      </div>

      {/* Goal cards */}
      <div className="space-y-4">
        {goals.length === 0 && (
          <div className="card text-center py-12">
            <Target size={32} className="mx-auto mb-3" style={{ color: 'var(--text-muted)' }} />
            <p className="font-medium" style={{ color: 'var(--text-secondary)' }}>Zatím nemáš žádné cíle</p>
            <p className="text-sm mt-1 mb-4" style={{ color: 'var(--text-muted)' }}>Vytvoř první finanční cíl a začni spořit</p>
            <button className="btn btn-primary" onClick={() => setShowAddModal(true)}>
              <Plus size={14} /> Přidat první cíl
            </button>
          </div>
        )}

        {goals.map((goal) => {
          const pct = Math.min(100, Math.round((goal.currentAmount / goal.targetAmount) * 100));
          const remaining = goal.targetAmount - goal.currentAmount;
          const isSelected = selected === goal.id;
          const color = goal.color || GOAL_COLORS[goal.type] || '#6c63ff';
          const forecast = forecasts[goal.id];

          return (
            <div
              key={goal.id}
              className="card"
              style={{
                transition: 'all 0.2s',
                boxShadow: isSelected ? `0 0 0 1px ${color}44, 0 8px 32px rgba(0,0,0,0.4)` : undefined,
              }}
            >
              <div
                className="flex items-start gap-4 cursor-pointer"
                onClick={async () => {
                  const next = isSelected ? null : goal.id;
                  setSelected(next);
                  if (next) await ensureForecast(next);
                }}
              >
                <div
                  className="w-12 h-12 rounded-xl flex items-center justify-center flex-shrink-0"
                  style={{ background: `${color}18` }}
                >
                  <Target size={20} style={{ color }} />
                </div>

                <div className="flex-1">
                  <div className="flex items-center justify-between mb-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h3 className="font-semibold" style={{ fontFamily: 'var(--font-display)', color: 'var(--text-primary)' }}>
                        {goal.name}
                      </h3>
<span className="badge" style={{
  background: `${RISK_COLORS[goal.riskProfile as keyof typeof RISK_COLORS]}18`,
  color: RISK_COLORS[goal.riskProfile as keyof typeof RISK_COLORS],
  fontSize: '0.65rem',
}}>
  {goal.type === 'investment'
    ? `Riziko: ${RISK_LABELS[goal.riskProfile as keyof typeof RISK_LABELS]}`
    : `Důležitost: ${PRIORITY_LABELS[goal.riskProfile as keyof typeof PRIORITY_LABELS]}`
  }
</span>
                      <span className="badge badge-muted" style={{ fontSize: '0.65rem' }}>
                        {TYPE_LABELS[goal.type as keyof typeof TYPE_LABELS]}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-2xl font-bold num-display" style={{ color }}>{pct}%</span>
                      <ChevronRight size={16} style={{
                        color: 'var(--text-muted)',
                        transform: isSelected ? 'rotate(90deg)' : undefined,
                        transition: 'transform 0.2s',
                      }} />
                    </div>
                  </div>

                  <div className="progress-bar mb-3">
                    <div className="progress-fill" style={{ width: `${pct}%`, background: color }} />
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
                  <div className="grid grid-cols-3 gap-4 mb-4">
                    <div className="p-3 rounded-xl" style={{ background: 'var(--bg-secondary)' }}>
                      <div className="text-xs mb-1" style={{ color: 'var(--text-muted)' }}>Odhadované dokončení</div>
                      <div className="font-semibold text-sm" style={{ color: forecast.onTrack ? 'var(--success)' : 'var(--danger)' }}>
                        {formatDate(forecast.estimatedCompletionDate)}
                      </div>
                      <div className="text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>
                        {forecast.onTrack ? '✓ Na správné cestě' : '⚠ Zpoždění'}
                      </div>
                    </div>
                    <div className="p-3 rounded-xl" style={{ background: 'var(--bg-secondary)' }}>
                      <div className="text-xs mb-1" style={{ color: 'var(--text-muted)' }}>Aktuální měsíční úspory</div>
                      <div className="font-semibold text-sm font-mono">{formatCurrency(forecast.currentMonthlySavings)}</div>
                    </div>
                    <div className="p-3 rounded-xl" style={{ background: 'var(--bg-secondary)' }}>
                      <div className="text-xs mb-1" style={{ color: 'var(--text-muted)' }}>Potřebné / měsíc</div>
                      <div className="font-semibold text-sm font-mono" style={{ color: 'var(--accent)' }}>
                        {formatCurrency(forecast.requiredMonthlyAmount)}
                      </div>
                    </div>
                  </div>

                  {/* Invest button */}
                  <button
                    className="btn btn-primary w-full gap-2"
                    style={{ background: color, borderColor: color }}
                    onClick={(e) => {
                      e.stopPropagation();
                      setInvestGoal(goal);
                    }}
                  >
                    <Wallet size={14} />
                    Investovat do tohoto cíle
                  </button>
                </div>
              )}

              {/* Invest button when not expanded */}
              {!isSelected && (
                <div className="mt-4 flex justify-end">
                  <button
                    className="btn btn-ghost gap-1.5"
                    style={{ fontSize: '0.75rem', color }}
                    onClick={(e) => {
                      e.stopPropagation();
                      setInvestGoal(goal);
                    }}
                  >
                    <TrendingUp size={13} /> Investovat
                  </button>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Modály */}
      {showAddModal && (
        <AddGoalModal
          onClose={() => setShowAddModal(false)}
          onCreated={fetchGoals}
        />
      )}

      {investGoal && (
        <InvestModal
          goal={investGoal}
          accounts={accounts}
          onClose={() => setInvestGoal(null)}
          onSuccess={fetchGoals}
        />
      )}
    </div>
  );
}