'use client';

import { Lightbulb, TrendingUp, DollarSign, ChevronRight } from 'lucide-react';
import { formatCurrency } from '@/lib/utils';
import { useState } from 'react';
import { X, Plus } from 'lucide-react';

import { useEffect } from 'react';

type SavingsRec = {
  title: string;
  currentSpending: number;
  suggestion: string;
  potentialSavings: number;
  priority: 'high' | 'medium' | 'low';
  services?: Array<{ name: string; amount: number }>;
  frequency?: string;
  averagePrice?: number;
  icon?: string;
};

type InvestmentRec = {
  asset: string;
  expectedReturn: number;
  risk: 'low' | 'medium' | 'high';
  reason: string;
  minimumAmount?: number;
  timeHorizon?: string;
  icon?: string;
};
type NewGoalFromRec = {
  name: string;
  asset: string;
  expectedReturn: number;
  risk: 'low' | 'medium' | 'high';
  minimumAmount: number;
  timeHorizon: string;
};

function AddGoalFromRecModal({
  rec,
  onClose,
  onCreated,
}: {
  rec: NewGoalFromRec;
  onClose: () => void;
  onCreated: () => void;
}) {
  const [targetAmount, setTargetAmount] = useState('');
  const [deadline, setDeadline] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [done, setDone] = useState(false);

  const handleSubmit = async () => {
    if (!targetAmount || !deadline) {
      setError('Vyplň cílovou částku a datum.');
      return;
    }
    setLoading(true);
    setError('');
    try {
      const res = await fetch('/api/goals', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: rec.asset,
          type: 'investment',
          targetAmount: parseFloat(targetAmount),
          currentAmount: 0,
          deadline,
          riskProfile: rec.risk,
        }),
      });
      if (!res.ok) throw new Error('Chyba');
      setDone(true);
      setTimeout(() => { onCreated(); onClose(); }, 1600);
    } catch {
      setError('Nepodařilo se vytvořit cíl.');
    } finally {
      setLoading(false);
    }
  };

  const RISK_COLORS = { low: 'var(--success)', medium: 'var(--warning)', high: 'var(--danger)' };
  const RISK_LABELS = { low: 'Nízké', medium: 'Střední', high: 'Vysoké' };
  const color = RISK_COLORS[rec.risk];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ background: 'rgba(0,0,0,0.7)', backdropFilter: 'blur(4px)' }}
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div className="card w-full max-w-sm" style={{ background: 'var(--bg-card)', border: `1px solid ${color}44` }}>
        {done ? (
          <div className="py-8 text-center">
            <div className="text-5xl mb-4">🎯</div>
            <div className="font-semibold text-lg" style={{ color: 'var(--success)' }}>Cíl byl přidán!</div>
            <div className="text-sm mt-1" style={{ color: 'var(--text-muted)' }}>
              Najdeš ho na stránce Finanční cíle
            </div>
          </div>
        ) : (
          <>
            <div className="flex items-center justify-between mb-5">
              <div>
                <h2 className="font-semibold" style={{ fontFamily: 'var(--font-display)' }}>Přidat jako cíl</h2>
                <p className="text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>{rec.asset}</p>
              </div>
              <button onClick={onClose} className="btn btn-ghost" style={{ padding: '0.4rem' }}>
                <X size={16} />
              </button>
            </div>

            {/* Info z doporučení */}
            <div className="p-3 rounded-xl mb-4 space-y-1.5" style={{ background: 'var(--bg-secondary)' }}>
              <div className="flex justify-between text-xs">
                <span style={{ color: 'var(--text-muted)' }}>Očekávaný výnos</span>
                <span className="font-mono font-semibold" style={{ color: 'var(--success)' }}>
                  {(rec.expectedReturn * 100).toFixed(1)}% / rok
                </span>
              </div>
              <div className="flex justify-between text-xs">
                <span style={{ color: 'var(--text-muted)' }}>Riziko</span>
                <span className="font-semibold" style={{ color }}>
                  {RISK_LABELS[rec.risk]}
                </span>
              </div>
              <div className="flex justify-between text-xs">
                <span style={{ color: 'var(--text-muted)' }}>Časový horizont</span>
                <span style={{ color: 'var(--text-primary)' }}>{rec.timeHorizon}</span>
              </div>
              <div className="flex justify-between text-xs">
                <span style={{ color: 'var(--text-muted)' }}>Min. investice</span>
                <span className="font-mono" style={{ color: 'var(--text-primary)' }}>
                  {rec.minimumAmount.toLocaleString('cs-CZ')} Kč
                </span>
              </div>
            </div>

            <div className="space-y-4">
              <div>
                <label className="text-xs font-medium mb-1.5 block" style={{ color: 'var(--text-secondary)' }}>
                  Cílová částka (Kč)
                </label>
                <input
                  type="number"
                  className="w-full px-3 py-2.5 rounded-xl text-sm font-mono"
                  style={{ background: 'var(--bg-secondary)', border: `1px solid ${targetAmount ? color : 'var(--border)'}`, color: 'var(--text-primary)', outline: 'none' }}
                  placeholder={`min. ${rec.minimumAmount.toLocaleString('cs-CZ')}`}
                  value={targetAmount}
                  onChange={(e) => setTargetAmount(e.target.value)}
                  autoFocus
                />
              </div>

              <div>
                <label className="text-xs font-medium mb-1.5 block" style={{ color: 'var(--text-secondary)' }}>
                  Časový horizont – datum cíle
                </label>
                <input
                  type="date"
                  className="w-full px-3 py-2 rounded-xl text-sm"
                  style={{ background: 'var(--bg-secondary)', border: '1px solid var(--border)', color: 'var(--text-primary)', outline: 'none' }}
                  value={deadline}
                  onChange={(e) => setDeadline(e.target.value)}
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
                  disabled={loading}
                  className="btn btn-primary flex-1 gap-2"
                  style={{ opacity: loading ? 0.6 : 1, background: color, borderColor: color }}
                >
                  <Plus size={14} />
                  {loading ? 'Ukládám...' : 'Přidat cíl'}
                </button>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

const PRIORITY_COLORS = { high: 'var(--danger)', medium: 'var(--warning)', low: 'var(--success)' };
const RISK_LABELS = { low: 'Nízké', medium: 'Střední', high: 'Vysoké' };

export default function RecommendationsPage() {
  const [addGoalRec, setAddGoalRec] = useState<NewGoalFromRec | null>(null);
  const [tab, setTab] = useState<'savings' | 'investment'>('savings');
  const [savingsRecs, setSavingsRecs] = useState<SavingsRec[]>([]);
  const [investmentRecs, setInvestmentRecs] = useState<InvestmentRec[]>([]);

  useEffect(() => {
    (async () => {
      try {
        const [sRes, iRes] = await Promise.all([
          fetch('/api/recommendations/savings'),
          fetch('/api/recommendations/investment'),
        ]);
        if (sRes.ok) {
          const sJson = await sRes.json();
          setSavingsRecs((sJson.data?.recommendations || []) as SavingsRec[]);
        }
        if (iRes.ok) {
          const iJson = await iRes.json();
          setInvestmentRecs((iJson.data?.recommendations || []) as InvestmentRec[]);
        }
      } catch {
        setSavingsRecs([]);
        setInvestmentRecs([]);
      }
    })();
  }, []);

  const totalSavings = savingsRecs.reduce((s, r) => s + r.potentialSavings, 0);

  return (
    <div className="space-y-8 animate-in">
      <div>
        <div className="text-xs font-mono mb-1" style={{ color: 'var(--accent)', letterSpacing: '0.1em' }}>AI DOPORUČENÍ</div>
        <h1 className="text-3xl font-bold" style={{ fontFamily: 'var(--font-display)' }}>Doporučení</h1>
        <p className="text-sm mt-1" style={{ color: 'var(--text-secondary)' }}>
          Personalizovaná doporučení na základě tvého chování
        </p>
      </div>

      {/* Tab switcher */}
      <div className="flex items-center gap-2">
        {[
          { key: 'savings', label: 'Úspora', icon: DollarSign },
          { key: 'investment', label: 'Investice', icon: TrendingUp },
        ].map(({ key, label, icon: Icon }) => (
          <button key={key} onClick={() => setTab(key as 'savings' | 'investment')}
            className="btn"
            style={{
              background: tab === key ? 'var(--accent)' : 'transparent',
              color: tab === key ? 'white' : 'var(--text-secondary)',
              border: `1px solid ${tab === key ? 'var(--accent)' : 'var(--border)'}`,
            }}>
            <Icon size={14} /> {label}
          </button>
        ))}
      </div>

      {tab === 'savings' && (
        <div className="space-y-4">
          {/* Total potential */}
          <div className="card" style={{ background: 'linear-gradient(135deg, rgba(0,212,170,0.08), rgba(108,99,255,0.08))' }}>
            <div className="flex items-center gap-4">
              <Lightbulb size={24} style={{ color: 'var(--success)' }} />
              <div>
                <div className="text-xs mb-1" style={{ color: 'var(--text-muted)' }}>Celkový potenciál úspor / měsíc</div>
                <div className="text-3xl font-bold num-display" style={{ color: 'var(--success)' }}>
                  +{formatCurrency(totalSavings)}
                </div>
              </div>
            </div>
          </div>

          {savingsRecs.map((rec, i) => (
            <div key={i} className="card">
              <div className="flex items-start justify-between mb-3">
                <div className="flex items-center gap-3">
                  <div className="text-2xl">{rec.icon}</div>
                  <div>
                    <h3 className="font-semibold" style={{ fontFamily: 'var(--font-display)', color: 'var(--text-primary)' }}>
                      {rec.title}
                    </h3>
                    <div className="text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>
                      Aktuální útrata: {formatCurrency(rec.currentSpending)} / měsíc
                    </div>
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-lg font-bold num-display" style={{ color: 'var(--success)' }}>
                    +{formatCurrency(rec.potentialSavings)}
                  </div>
                  <div className="text-xs" style={{ color: 'var(--text-muted)' }}>potenciální úspora</div>
                </div>
              </div>

              {rec.services && (
                <div className="flex items-center gap-2 mb-3 flex-wrap">
                  {rec.services.map((s) => (
                    <span key={s.name} className="badge badge-muted">
                      {s.name} · {formatCurrency(s.amount)}
                    </span>
                  ))}
                </div>
              )}

              <div className="p-3 rounded-xl mb-3 text-sm" style={{ background: 'var(--bg-secondary)', color: 'var(--text-secondary)' }}>
                💡 {rec.suggestion}
              </div>

              <div className="flex items-center justify-between">
                <span className="badge" style={{
                  background: `${PRIORITY_COLORS[rec.priority as keyof typeof PRIORITY_COLORS]}18`,
                  color: PRIORITY_COLORS[rec.priority as keyof typeof PRIORITY_COLORS],
                  fontSize: '0.65rem',
                }}>
                  Priorita: {rec.priority === 'high' ? 'Vysoká' : rec.priority === 'medium' ? 'Střední' : 'Nízká'}
                </span>
                <button className="btn btn-ghost" style={{ fontSize: '0.75rem', padding: '0.375rem 0.75rem' }}>
                  Zobrazit detail <ChevronRight size={12} />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {tab === 'investment' && (
        <div className="space-y-4">
          {investmentRecs.map((rec, i) => (
            <div key={i} className="card">
              <div className="flex items-start justify-between mb-3">
                <div className="flex items-center gap-3">
                  <div className="text-2xl">{rec.icon}</div>
                  <div>
                    <h3 className="font-semibold" style={{ fontFamily: 'var(--font-display)', color: 'var(--text-primary)' }}>
                      {rec.asset}
                    </h3>
                    <div className="flex items-center gap-2 mt-1">
                      <span className="badge badge-muted" style={{ fontSize: '0.65rem' }}>
                        Horizont: {rec.timeHorizon}
                      </span>
                      <span className="badge" style={{
                        fontSize: '0.65rem',
                        background: `${PRIORITY_COLORS[rec.risk as keyof typeof PRIORITY_COLORS]}18`,
                        color: PRIORITY_COLORS[rec.risk as keyof typeof PRIORITY_COLORS],
                      }}>
                        Riziko: {RISK_LABELS[rec.risk as keyof typeof RISK_LABELS]}
                      </span>
                    </div>
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-2xl font-bold num-display" style={{ color: 'var(--success)' }}>
                    {(rec.expectedReturn * 100).toFixed(1)}%
                  </div>
                  <div className="text-xs" style={{ color: 'var(--text-muted)' }}>očekávaný výnos / rok</div>
                </div>
              </div>
              <div className="p-3 rounded-xl text-sm" style={{ background: 'var(--bg-secondary)', color: 'var(--text-secondary)' }}>
                {rec.reason}
              </div>
              <div className="flex items-center justify-between mt-3">
                <div className="text-xs" style={{ color: 'var(--text-muted)' }}>
                  Min. investice: <span className="font-mono">{formatCurrency(rec.minimumAmount || 0)}</span>
                </div>
<button
  className="btn btn-primary"
  style={{ fontSize: '0.75rem', padding: '0.375rem 0.875rem' }}
  onClick={() => setAddGoalRec({
    name: rec.asset,
    asset: rec.asset,
    expectedReturn: rec.expectedReturn,
    risk: rec.risk,
    minimumAmount: rec.minimumAmount || 0,
    timeHorizon: rec.timeHorizon || '',
  })}
>
  Začít investovat
</button>
              </div>
            </div>
          ))}
        </div>
      )}
      {addGoalRec && (
  <AddGoalFromRecModal
    rec={addGoalRec}
    onClose={() => setAddGoalRec(null)}
    onCreated={() => setAddGoalRec(null)}
  />
)}
    </div>
  );
}
