'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { countDueWords, REMINDER_DAY_KEY, REMINDER_OFF_KEY } from '@/lib/learning/due';
import { STORAGE_KEY } from '@/lib/learning/storage';

// Once a day, a small note when saved words are due for review. Never on the
// learning page itself or while watching; closing it hides it until tomorrow.
const HIDDEN_ON = ['/learning', '/watch', '/admin', '/login'];
const today = () => new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Ulaanbaatar' });

export default function StudyReminder() {
  const pathname = usePathname() ?? '/';
  const [due, setDue] = useState(0);
  useEffect(() => {
    try {
      if (localStorage.getItem(REMINDER_OFF_KEY) === '1') return;
      if (localStorage.getItem(REMINDER_DAY_KEY) === today()) return;
      const keys = [STORAGE_KEY];
      for (let index = 0; index < localStorage.length; index++) {
        const key = localStorage.key(index);
        if (key?.startsWith('vxnta.learning.') && key.endsWith('.v2')) keys.push(key);
      }
      // eslint-disable-next-line react-hooks/set-state-in-effect -- Storage is only readable after hydration.
      setDue(countDueWords(keys, (key) => localStorage.getItem(key), Date.now()));
    } catch {
      /* Storage unavailable: no reminder. */
    }
  }, []);
  if (!due || HIDDEN_ON.some((path) => pathname.startsWith(path))) return null;
  const close = (forever = false) => {
    try {
      localStorage.setItem(forever ? REMINDER_OFF_KEY : REMINDER_DAY_KEY, forever ? '1' : today());
    } catch {}
    setDue(0);
  };
  return (
    <aside
      aria-label="Үг давтах сануулга"
      className="fixed inset-x-3 bottom-20 z-40 mx-auto flex max-w-md items-center gap-3 rounded-2xl border border-[#c9a227]/40 bg-slate-950/95 p-3 text-sm text-white shadow-2xl backdrop-blur md:bottom-6"
    >
      <Link href="/learning" onClick={() => close()} className="flex-1">
        <span className="font-semibold text-[#e7c779]">Өнөөдөр {due} үг давтах</span>
        <span className="block text-xs text-slate-400">2 минут · Санаж буйгаа шалгаарай →</span>
      </Link>
      <button
        type="button"
        onClick={() => close(true)}
        className="shrink-0 text-xs text-slate-500 underline"
      >
        Дахиж бүү сануул
      </button>
      <button
        type="button"
        onClick={() => close()}
        aria-label="Сануулгыг хаах"
        className="shrink-0 rounded-lg p-1 text-slate-400 hover:text-white"
      >
        <X size={16} aria-hidden="true" />
      </button>
    </aside>
  );
}
