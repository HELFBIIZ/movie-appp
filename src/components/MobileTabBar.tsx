'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { BookOpen, Bookmark, Clapperboard, Home, Search } from 'lucide-react';

const TABS = [
  { href: '/', label: 'Нүүр', icon: Home, match: (path: string) => path === '/' },
  {
    href: '/movies',
    label: 'Кино',
    icon: Clapperboard,
    match: (path: string) => path.startsWith('/movie'),
  },
  {
    href: '/movies?focus=search',
    label: 'Хайх',
    icon: Search,
    match: () => false,
  },
  {
    href: '/watchlist',
    label: 'Жагсаалт',
    icon: Bookmark,
    match: (path: string) => path.startsWith('/watchlist'),
  },
  {
    href: '/learning',
    label: 'Сургалт',
    icon: BookOpen,
    match: (path: string) => path.startsWith('/learning'),
  },
];

// Phone-only bottom navigation: the main sections stay one thumb-tap away.
export default function MobileTabBar() {
  const pathname = usePathname() || '/';
  if (pathname.startsWith('/admin')) return null;
  return (
    <nav
      aria-label="Доод цэс"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-[#c9a227]/20 bg-[#0b0906]/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden"
    >
      <ul className="grid grid-cols-5">
        {TABS.map(({ href, label, icon: Icon, match }) => {
          const active = match(pathname);
          return (
            <li key={href}>
              <Link
                href={href}
                aria-current={active ? 'page' : undefined}
                className={`flex flex-col items-center gap-0.5 py-2 text-[11px] font-medium transition ${
                  active ? 'text-[#e7c779]' : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <Icon aria-hidden="true" className="h-5 w-5" />
                {label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
