'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  LayoutDashboard,
  ArrowLeftRight,
  BarChart3,
  Target,
  Wallet,
  Lightbulb,
  TrendingUp,
  Activity,
  Network,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { useEffect, useState } from 'react';

type UserInfo = {
  name: string;
  currency: string;
  banks: string[];
};

function SidebarUser() {
  const [user, setUser] = useState<UserInfo | null>(null);

  useEffect(() => {
    (async () => {
      try {
        const res = await fetch('/api/user');
        if (res.ok) {
          const json = await res.json();
          setUser(json.data as UserInfo);
        }
      } catch {
        // keep null
      }
    })();
  }, []);

  const initials = user
    ? user.name.split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase()
    : '';
  const banksLabel = user ? user.banks.join(' + ') : '';

  return (
    <div className="mx-4 mb-4 p-3 rounded-xl" style={{ background: 'var(--bg-tertiary)' }}>
      <div className="flex items-center gap-3">
        <div className="w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold"
          style={{ background: 'linear-gradient(135deg, var(--accent), #a78bfa)' }}>
          {initials}
        </div>
        <div className="min-w-0 flex-1">
          <div className="text-sm font-medium truncate" style={{ color: 'var(--text-primary)' }}>
            {user?.name || ''}
          </div>
          <div className="text-xs truncate" style={{ color: 'var(--text-muted)' }}>
            {user ? `${user.currency} · ${banksLabel}` : ''}
          </div>
        </div>
        <span className="status-dot active flex-shrink-0" />
      </div>
    </div>
  );
}

function SidebarFooter() {
  const [connected, setConnected] = useState<boolean | null>(null);

  useEffect(() => {
    (async () => {
      try {
        const res = await fetch('/api/user');
        setConnected(res.ok);
      } catch {
        setConnected(false);
      }
    })();
  }, []);

  return (
    <div className="p-4 text-xs" style={{ color: 'var(--text-muted)', borderTop: '1px solid var(--border)' }}>
      <div className="flex items-center gap-2 mb-1">
        <Activity size={12} style={{ color: connected ? 'var(--success)' : 'var(--danger)' }} />
        <span>{connected ? 'Neo4j připojen' : connected === false ? 'Neo4j nepřipojen' : 'Připojování...'}</span>
      </div>
    </div>
  );
}

const navItems = [
  { href: '/', label: 'Dashboard', icon: LayoutDashboard },
  { href: '/transactions', label: 'Transakce', icon: ArrowLeftRight },
  { href: '/analytics', label: 'Analýzy', icon: BarChart3 },
  { href: '/budget', label: 'Rozpočet', icon: Wallet },
  { href: '/goals', label: 'Cíle', icon: Target },
  { href: '/recommendations', label: 'Doporučení', icon: Lightbulb },
];

export function Sidebar() {
  const pathname = usePathname();

  return (
    <aside className="fixed left-0 top-0 h-screen w-64 flex flex-col z-50"
      style={{ background: 'var(--bg-secondary)', borderRight: '1px solid var(--border)' }}>
      
      {/* Logo */}
      <div className="p-6 pb-4">
        <div className="flex items-center gap-3">
          <div className="relative">
            <div className="w-8 h-8 rounded-lg flex items-center justify-center"
              style={{ background: 'var(--accent)' }}>
              <Network size={16} color="white" />
            </div>
            <div className="absolute -inset-1 rounded-xl opacity-20 blur-sm"
              style={{ background: 'var(--accent)' }} />
          </div>
          <div>
            <div className="font-bold text-sm leading-tight"
              style={{ fontFamily: 'var(--font-display)', color: 'var(--text-primary)' }}>
              Finance
            </div>
            <div className="text-xs" style={{ color: 'var(--accent)', fontFamily: 'var(--font-mono)' }}>
              Network
            </div>
          </div>
        </div>
      </div>

      {/* User */}
      <SidebarUser />

      {/* Nav */}
      <nav className="flex-1 px-3 space-y-1 overflow-y-auto">
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = pathname === item.href || (item.href !== '/' && pathname.startsWith(item.href));
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                'flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all duration-150',
                active
                  ? 'text-white'
                  : 'hover:text-white'
              )}
              style={{
                background: active ? 'var(--accent)' : 'transparent',
                color: active ? 'white' : 'var(--text-secondary)',
                boxShadow: active ? '0 4px 16px rgba(108,99,255,0.3)' : undefined,
              }}
              onMouseEnter={(e) => {
                if (!active) {
                  e.currentTarget.style.background = 'var(--accent-muted)';
                  e.currentTarget.style.color = 'var(--text-primary)';
                }
              }}
              onMouseLeave={(e) => {
                if (!active) {
                  e.currentTarget.style.background = 'transparent';
                  e.currentTarget.style.color = 'var(--text-secondary)';
                }
              }}
            >
              <Icon size={16} />
              {item.label}
            </Link>
          );
        })}
      </nav>

      {/* Footer */}
      <SidebarFooter />
    </aside>
  );
}
