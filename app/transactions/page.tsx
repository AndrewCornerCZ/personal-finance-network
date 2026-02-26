'use client';

import { useState } from 'react';
import { Search, Filter, ArrowUpRight, ArrowDownLeft, ArrowLeftRight, Calendar } from 'lucide-react';
import { formatCurrency, formatDate } from '@/lib/utils';

import { useEffect } from 'react';

type Tx = {
  id: string;
  date: string;
  amount: number;
  description: string;
  type: 'income' | 'expense' | 'transfer';
  status: string;
  categoryName?: string;
  categoryColor?: string;
  accountName?: string;
  anomaly?: boolean;
};

const TYPE_LABELS = { income: 'Příjem', expense: 'Výdaj', transfer: 'Transfer' };
const TYPE_COLORS = { income: 'var(--success)', expense: 'var(--text-primary)', transfer: 'var(--info)' };

export default function TransactionsPage() {
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState<'all' | 'income' | 'expense' | 'transfer'>('all');
  const [transactions, setTransactions] = useState<Tx[]>([]);

  useEffect(() => {
    const load = async () => {
      try {
        const params = new URLSearchParams();
        if (typeFilter !== 'all') params.set('type', typeFilter);
        if (search) params.set('search', search);
        const res = await fetch(`/api/transactions?${params.toString()}`);
        const json = await res.json();
        const data = (json.data || []) as Array<Record<string, unknown>>;
        setTransactions(
          data.map((t) => ({
            id: t.id as string,
            date: t.date as string,
            amount: t.amount as number,
            description: (t.description as string) || '',
            type: (t.type as Tx['type']) || 'expense',
            status: (t.status as string) || 'completed',
            categoryName: (t.categoryName as string) || 'Nezařazeno',
            categoryColor: (t.categoryColor as string) || '#6c63ff',
            accountName: (t.accountName as string) || '',
          })),
        );
      } catch {
        setTransactions([]);
      }
    };
    load();
  }, [search, typeFilter]);

  const totalIncome = transactions.filter(t => t.type === 'income').reduce((s, t) => s + t.amount, 0);
  const totalExpenses = transactions.filter(t => t.type === 'expense').reduce((s, t) => s + t.amount, 0);

  return (
    <div className="space-y-6 animate-in">
      <div>
        <div className="text-xs font-mono mb-1" style={{ color: 'var(--accent)', letterSpacing: '0.1em' }}>
          {new Intl.DateTimeFormat('cs-CZ', { month: 'long', year: 'numeric' }).format(new Date()).toUpperCase()}
        </div>
        <h1 className="text-3xl font-bold" style={{ fontFamily: 'var(--font-display)' }}>Transakce</h1>
      </div>

      {/* Summary */}
      <div className="grid grid-cols-3 gap-4">
        {[
          { label: 'Příjmy', value: totalIncome, color: 'var(--success)', prefix: '+' },
          { label: 'Výdaje', value: totalExpenses, color: 'var(--danger)', prefix: '-' },
          { label: 'Počet transakcí', value: transactions.length, color: 'var(--text-primary)', prefix: '', format: 'count' },
        ].map((s, i) => (
          <div key={i} className="card">
            <div className="text-xs mb-2" style={{ color: 'var(--text-muted)' }}>{s.label}</div>
            <div className="text-xl font-bold num-display" style={{ color: s.color }}>
              {s.format === 'count' ? s.value : `${s.prefix}${formatCurrency(s.value as number)}`}
            </div>
          </div>
        ))}
      </div>

      {/* Filters */}
      <div className="card">
        <div className="flex items-center gap-3 mb-4">
          <div className="relative flex-1">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2" style={{ color: 'var(--text-muted)' }} />
            <input
              className="input pl-9"
              placeholder="Hledat transakce..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <div className="flex items-center gap-2">
            {(['all', 'income', 'expense', 'transfer'] as const).map((t) => (
              <button
                key={t}
                onClick={() => setTypeFilter(t)}
                className="btn btn-ghost"
                style={{
                  fontSize: '0.75rem',
                  padding: '0.375rem 0.875rem',
                  background: typeFilter === t ? 'var(--accent)' : undefined,
                  color: typeFilter === t ? 'white' : undefined,
                  borderColor: typeFilter === t ? 'var(--accent)' : undefined,
                }}>
                {t === 'all' ? 'Vše' : TYPE_LABELS[t]}
              </button>
            ))}
          </div>
        </div>

        {/* Table */}
        <div className="overflow-auto">
          <table className="w-full text-sm">
            <thead>
              <tr style={{ borderBottom: '1px solid var(--border)' }}>
                {['Datum', 'Popis', 'Kategorie', 'Účet', 'Typ', 'Částka'].map((h) => (
                  <th key={h} className="text-left py-2.5 px-3 text-xs font-medium"
                    style={{ color: 'var(--text-muted)' }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {transactions.map((tx, i) => {
                const isIncome = tx.type === 'income';
                const isTransfer = tx.type === 'transfer';
                const Icon = isIncome ? ArrowDownLeft : isTransfer ? ArrowLeftRight : ArrowUpRight;
                const amountColor = isIncome ? 'var(--success)' : isTransfer ? 'var(--info)' : 'var(--text-primary)';
                const anomaly = tx.anomaly;                
                return (
                  <tr key={tx.id}
                    style={{ borderBottom: '1px solid var(--border)', background: anomaly ? 'rgba(239,68,68,0.04)' : undefined }}>
                    <td className="py-3 px-3 font-mono text-xs" style={{ color: 'var(--text-muted)' }}>
                      {formatDate(tx.date)}
                    </td>
                    <td className="py-3 px-3">
                      <div className="flex items-center gap-2">
                        <div className="w-7 h-7 rounded-lg flex items-center justify-center flex-shrink-0"
                          style={{ background: `${tx.categoryColor}18` }}>
                          <Icon size={12} style={{ color: tx.categoryColor }} />
                        </div>
                        <span style={{ color: 'var(--text-primary)' }}>{tx.description}</span>
                        {anomaly && <span className="badge badge-danger" style={{ fontSize: '0.6rem' }}>⚠</span>}
                      </div>
                    </td>
                    <td className="py-3 px-3">
                      <div className="flex items-center gap-1.5 text-xs">
                        <div className="w-2 h-2 rounded-full" style={{ background: tx.categoryColor }} />
                        <span style={{ color: 'var(--text-secondary)' }}>{tx.categoryName}</span>
                      </div>
                    </td>
                    <td className="py-3 px-3 text-xs" style={{ color: 'var(--text-muted)' }}>
                      {tx.accountName}
                    </td>
                    <td className="py-3 px-3">
                      <span className={`badge ${isIncome ? 'badge-success' : isTransfer ? 'badge-info' : 'badge-muted'}`}>
                        {TYPE_LABELS[tx.type as keyof typeof TYPE_LABELS]}
                      </span>
                    </td>
                    <td className="py-3 px-3 font-mono font-semibold text-right"
                      style={{ color: amountColor }}>
                      {isIncome ? '+' : isTransfer ? '' : '-'}{formatCurrency(tx.amount)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
