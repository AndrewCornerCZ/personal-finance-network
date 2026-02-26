'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { AlertTriangle, ArrowRight } from 'lucide-react';
import { formatCurrency, formatDate } from '@/lib/utils';

type AnomalyData = {
  transactionId: string;
  date: string;
  amount: number;
  merchant: string;
  category: string;
  anomalyScore: number;
};

export function AnomalyAlert() {
  const [anomalies, setAnomalies] = useState<AnomalyData[] | null>(null);

  useEffect(() => {
    (async () => {
      try {
        const res = await fetch('/api/analytics/anomalies?threshold=0.7');
        if (res.ok) {
          const json = await res.json();
          setAnomalies((json.data?.anomalies || []) as AnomalyData[]);
        }
      } catch {
        setAnomalies(null);
      }
    })();
  }, []);
  if (!anomalies || anomalies.length === 0) return null;

  const topAnomaly = anomalies[0];

  return (
    <div
      className="rounded-xl p-4 flex items-center gap-4"
      style={{
        background: 'rgba(239,68,68,0.06)',
        border: '1px solid rgba(239,68,68,0.2)',
      }}
    >
      <div
        className="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0"
        style={{ background: 'rgba(239,68,68,0.12)' }}
      >
        <AlertTriangle size={18} style={{ color: 'var(--danger)' }} />
      </div>
      <div className="flex-1">
        <div className="font-medium text-sm" style={{ color: 'var(--danger)' }}>
          Detekována podezřelá transakce
        </div>
        <div className="text-xs mt-0.5" style={{ color: 'var(--text-secondary)' }}>
          {topAnomaly.merchant} · {formatCurrency(topAnomaly.amount)} · {formatDate(topAnomaly.date)} · Skóre anomálie:{' '}
          {(topAnomaly.anomalyScore * 100).toFixed(0)}%
        </div>
      </div>
      <Link href="/analytics" className="btn btn-ghost" style={{ fontSize: '0.75rem', flexShrink: 0 }}>
        Zobrazit <ArrowRight size={12} />
      </Link>
    </div>
  );
}
