'use client';

import { Lightbulb, TrendingUp, DollarSign, ChevronRight } from 'lucide-react';
import { formatCurrency } from '@/lib/utils';
import { useState } from 'react';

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

const PRIORITY_COLORS = { high: 'var(--danger)', medium: 'var(--warning)', low: 'var(--success)' };
const RISK_LABELS = { low: 'Nízké', medium: 'Střední', high: 'Vysoké' };

export default function RecommendationsPage() {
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
                <button className="btn btn-primary" style={{ fontSize: '0.75rem', padding: '0.375rem 0.875rem' }}>
                  Začít investovat
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
