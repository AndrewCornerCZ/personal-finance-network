'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, ArrowUpRight, ArrowDownLeft, ArrowLeftRight } from 'lucide-react';
import { formatCurrency, formatDate } from '@/lib/utils';

type Tx = {
  id: string;
  date: string;
  amount: number;
  description: string;
  type: 'income' | 'expense' | 'transfer';
  categoryName?: string;
  categoryColor?: string;
};

export function RecentTransactions() {
  const [transactions, setTransactions] = useState<Tx[]>([]);

  useEffect(() => {
    const fetchTx = async () => {
      try {
        const res = await fetch('/api/transactions?limit=6');
        const json = await res.json();
        const data = (json.data || []) as Array<Record<string, unknown>>;
        setTransactions(
          data.map((t) => ({
            id: t.id as string,
            date: t.date as string,
            amount: t.amount as number,
            description: (t.description as string) || '',
            type: (t.type as Tx['type']) || 'expense',
            categoryName: (t.categoryName as string) || 'Nezařazeno',
            categoryColor: (t.categoryColor as string) || '#6c63ff',
          })),
        );
      } catch {
        setTransactions([]);
      }
    };
    fetchTx();
  }, []);
  return (
    <div className="card h-full">
      <div className="flex items-center justify-between mb-5">
        <div>
          <h2 className="font-semibold text-base" style={{ fontFamily: 'var(--font-display)' }}>
            Poslední transakce
          </h2>
          <p className="text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>
            {new Intl.DateTimeFormat('cs-CZ', { month: 'long', year: 'numeric' }).format(new Date())}
          </p>
        </div>
        <Link href="/transactions" className="btn btn-ghost" style={{ fontSize: '0.75rem', padding: '0.375rem 0.75rem' }}>
          Vše <ArrowRight size={12} />
        </Link>
      </div>

      <div className="space-y-1">
        {transactions.map((tx) => {
          const isIncome = tx.type === 'income';
          const isTransfer = tx.type === 'transfer';
          const Icon = isIncome ? ArrowDownLeft : isTransfer ? ArrowLeftRight : ArrowUpRight;
          const amountColor = isIncome ? 'var(--success)' : isTransfer ? 'var(--info)' : 'var(--text-primary)';
          const prefix = isIncome ? '+' : isTransfer ? '' : '-';
          const anomaly = tx.amount > 10000 && tx.type === 'expense';

          return (
            <div key={tx.id} className="flex items-center gap-3 p-2 rounded-xl transition-colors"
              style={{ cursor: 'default' }}
              onMouseEnter={(e) => (e.currentTarget.style.background = 'var(--bg-secondary)')}
              onMouseLeave={(e) => (e.currentTarget.style.background = 'transparent')}>
              <div className="w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0"
                style={{ background: `${tx.categoryColor}18` }}>
                <Icon size={14} style={{ color: tx.categoryColor }} />
              </div>
              <div className="flex-1 min-w-0">
                <div className="text-sm font-medium truncate flex items-center gap-1.5" style={{ color: 'var(--text-primary)' }}>
                  {tx.description}
                  {anomaly && <span className="badge badge-danger" style={{ fontSize: '0.6rem' }}>⚠ anomálie</span>}
                </div>
                <div className="text-xs flex items-center gap-1.5" style={{ color: 'var(--text-muted)' }}>
                  <span style={{
                    display: 'inline-block',
                    width: 6, height: 6,
                    borderRadius: '50%',
                    background: tx.categoryColor,
                    flexShrink: 0,
                  }} />
                  {tx.categoryName} · {formatDate(tx.date)}
                </div>
              </div>
              <div className="text-sm font-mono font-semibold flex-shrink-0" style={{ color: amountColor }}>
                {prefix}{formatCurrency(tx.amount)}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
