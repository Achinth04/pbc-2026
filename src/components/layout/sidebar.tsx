'use client';
import { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { cn } from '@/lib/utils';
import { LayoutDashboard, TrendingUp, ArrowLeftRight, Bot, FlaskConical, Scale, Zap, History, LucideIcon, Menu } from 'lucide-react';

const links: { href: string; label: string; icon?: LucideIcon; indent?: boolean }[] = [
  { href: '/', label: 'Dashboard', icon: LayoutDashboard },
  { href: '/markets', label: 'Markets', icon: TrendingUp },
  { href: '/compare', label: 'Compare', icon: Scale },
  { href: '/trades', label: 'Trades', icon: ArrowLeftRight },
  { href: '/signals', label: 'Signals', icon: Zap },
  { href: '/agent', label: 'Agent', icon: Bot },
  { href: '/agent/runs', label: 'Run History', icon: History, indent: true },
  { href: '/backtest', label: 'Backtest', icon: FlaskConical },
];

export function Sidebar() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  return (
    <>
      <button
        className="fixed top-4 left-4 z-50 md:hidden bg-card border border-border text-foreground p-2 rounded"
        onClick={() => setOpen(true)}
        aria-label="Open menu"
      >
        <Menu className="size-5" />
      </button>

      {open && (
        <div
          className="fixed inset-0 z-40 bg-black/50 md:hidden"
          onClick={() => setOpen(false)}
        />
      )}

      <aside
        className={cn(
          'fixed md:static inset-y-0 left-0 z-50 w-52 bg-sidebar border-r border-sidebar-border flex flex-col p-4 transition-transform md:translate-x-0',
          open ? 'translate-x-0' : '-translate-x-full'
        )}
      >
        <div className="mb-8 px-1">
          <h1 className="text-lg font-bold text-primary tracking-tight">EdgeRunner</h1>
          <span className="text-xs text-muted-foreground">Trading Agent</span>
        </div>
        <nav className="space-y-0.5 flex-1">
          {links.map((link) => {
            const Icon = link.icon;
            const active = pathname === link.href;
            return (
              <Link
                key={link.href}
                href={link.href}
                onClick={() => setOpen(false)}
                className={cn(
                  'flex items-center gap-2.5 px-3 py-2 rounded text-sm transition-colors',
                  link.indent && 'pl-7',
                  active
                    ? 'bg-sidebar-accent text-foreground border-l-2 border-primary'
                    : 'text-muted-foreground hover:text-foreground hover:bg-sidebar-accent border-l-2 border-transparent'
                )}
              >
                {Icon && <Icon className="size-4 shrink-0" />}
                {link.label}
              </Link>
            );
          })}
        </nav>
        <div className="pt-4 border-t border-sidebar-border">
          <div className="flex items-center gap-2 px-3 py-2">
            <span className="size-2 rounded-full bg-profit animate-pulse" />
            <span className="text-xs text-muted-foreground">System Online</span>
          </div>
        </div>
      </aside>
    </>
  );
}
