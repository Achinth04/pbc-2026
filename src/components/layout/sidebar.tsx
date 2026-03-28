'use client';
import { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { cn } from '@/lib/utils';
import {
  LayoutDashboard, TrendingUp, ArrowLeftRight, Bot, FlaskConical,
  Scale, Zap, History, LucideIcon, Menu, X,
} from 'lucide-react';
import { ThemeToggle } from './theme-toggle';

interface NavLink {
  href: string;
  label: string;
  icon?: LucideIcon;
  indent?: boolean;
}

const sections: { label?: string; links: NavLink[] }[] = [
  {
    links: [
      { href: '/', label: 'Dashboard', icon: LayoutDashboard },
    ],
  },
  {
    label: 'ANALYTICS',
    links: [
      { href: '/markets', label: 'Markets', icon: TrendingUp },
      { href: '/compare', label: 'Compare', icon: Scale },
      { href: '/signals', label: 'Signals', icon: Zap },
    ],
  },
  {
    label: 'TRADING',
    links: [
      { href: '/trades', label: 'Trades', icon: ArrowLeftRight },
      { href: '/agent', label: 'Agent', icon: Bot },
      { href: '/agent/runs', label: 'Run History', icon: History, indent: true },
      { href: '/backtest', label: 'Backtest', icon: FlaskConical },
    ],
  },
];

export function Sidebar() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  return (
    <>
      <button
        className="fixed top-4 left-4 z-50 md:hidden bg-card border border-border text-foreground p-1.5 rounded"
        onClick={() => setOpen(true)}
        aria-label="Open menu"
      >
        <Menu className="size-4" />
      </button>

      {open && (
        <div
          className="fixed inset-0 z-40 bg-black/60 md:hidden"
          onClick={() => setOpen(false)}
        />
      )}

      <aside
        className={cn(
          'fixed md:static inset-y-0 left-0 z-50 w-52 bg-sidebar border-r border-sidebar-border flex flex-col transition-transform md:translate-x-0',
          open ? 'translate-x-0' : '-translate-x-full'
        )}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-4 py-4 border-b border-sidebar-border">
          <div>
            <h1 className="text-sm font-bold text-foreground tracking-tight">EdgeRunner</h1>
            <span className="text-[10px] text-muted-foreground uppercase tracking-widest">Trading Agent</span>
          </div>
          <button
            className="md:hidden text-muted-foreground hover:text-foreground"
            onClick={() => setOpen(false)}
          >
            <X className="size-4" />
          </button>
        </div>

        {/* Nav */}
        <nav className="flex-1 px-2 py-3 space-y-4 overflow-y-auto">
          {sections.map((section, si) => (
            <div key={si}>
              {section.label && (
                <p className="px-2 mb-1 text-[10px] font-semibold tracking-widest text-muted-foreground/60 uppercase">
                  {section.label}
                </p>
              )}
              <div className="space-y-0.5">
                {section.links.map((link) => {
                  const Icon = link.icon;
                  const active = pathname === link.href;
                  return (
                    <Link
                      key={link.href}
                      href={link.href}
                      onClick={() => setOpen(false)}
                      className={cn(
                        'flex items-center gap-2.5 px-2.5 py-1.5 rounded text-sm transition-colors',
                        link.indent && 'pl-7',
                        active
                          ? 'bg-sidebar-accent text-foreground font-medium'
                          : 'text-muted-foreground hover:text-foreground hover:bg-sidebar-accent/60'
                      )}
                    >
                      {Icon && <Icon className="size-3.5 shrink-0" />}
                      <span className="text-[13px]">{link.label}</span>
                    </Link>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>

        {/* Footer */}
        <div className="px-3 py-3 border-t border-sidebar-border flex items-center justify-between">
          <div className="flex items-center gap-1.5">
            <span className="size-1.5 rounded-full bg-profit animate-pulse" />
            <span className="text-[11px] text-muted-foreground">Online</span>
          </div>
          <ThemeToggle />
        </div>
      </aside>
    </>
  );
}
