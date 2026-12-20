'use client';

import Link from 'next/link';
import { useEffect } from 'react';

// Shown when a page throws while rendering; the header and footer may be the
// part that failed, so this stays self-contained.
export default function PageError({ error, reset }) {
  useEffect(() => {
    // Only the digest: never log error details that could hold user data.
    console.error('Page error', error?.digest ?? '');
  }, [error]);
  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-950 px-4 text-white">
      <section className="max-w-md text-center" role="alert">
        <h1 className="text-2xl font-black">Уучлаарай, алдаа гарлаа</h1>
        <p className="mt-3 text-slate-400">
          Хуудсыг ачаалах үед асуудал гарлаа. Дахин оролдоод болохгүй бол нүүр хуудас руу буцна уу.
        </p>
        <div className="mt-6 flex justify-center gap-3">
          <button
            type="button"
            onClick={() => reset()}
            className="rounded-lg bg-[#c9a227] px-5 py-3 font-semibold text-[#1a150b]"
          >
            Дахин оролдох
          </button>
          <Link href="/" className="rounded-lg border border-white/20 px-5 py-3 font-semibold">
            Нүүр хуудас
          </Link>
        </div>
      </section>
    </main>
  );
}
