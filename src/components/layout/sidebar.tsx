'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { cn } from '@/lib/utils';

const links = [
  { href: '/', label: 'Dashboard' },
  { href: '/markets', label: 'Markets' },
  { href: '/trades', label: 'Trades' },
  { href: '/agent', label: 'Agent' },
  { href: '/backtest', label: 'Backtest' },
];

export function Sidebar() {
  const pathname = usePathname();
  return (
    <aside className="w-52 bg-gray-900 border-r border-gray-800 flex flex-col p-4">
      <h1 className="text-lg font-bold text-white mb-8">EdgeRunner</h1>
      <nav className="space-y-1">
        {links.map((link) => (
          <Link
            key={link.href}
            href={link.href}
            className={cn(
              'block px-3 py-2 rounded text-sm',
              pathname === link.href
                ? 'bg-blue-600 text-white'
                : 'text-gray-400 hover:text-white hover:bg-gray-800'
            )}
          >
            {link.label}
          </Link>
        ))}
      </nav>
    </aside>
  );
}
