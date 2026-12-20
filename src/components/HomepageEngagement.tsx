'use client';

import Link from 'next/link';
import { ArrowRight, BookOpen, Bookmark, Sparkles } from 'lucide-react';
import { useLearningAccount } from '@/components/learning/LearningAccount';

export default function HomepageEngagement() {
  const account = useLearningAccount();
  const savedItems = account.snapshot.progress.items.length;

  return (
    <section
      aria-label="Жагсаалт болон сургалт"
      className="mx-auto grid max-w-6xl gap-4 px-4 py-8 md:grid-cols-2"
    >
      <article className="rounded-2xl border border-[#c9a227]/25 bg-gradient-to-br from-[#171b22] to-[#0d1118] p-6 text-[#e9e2d3] shadow-lg shadow-black/20">
        <div className="flex items-center gap-3 text-[#e7c779]">
          <Bookmark aria-hidden="true" className="h-5 w-5" />
          <p className="text-xs font-semibold uppercase tracking-[0.2em]">Миний жагсаалт</p>
        </div>
        <h2 className="mt-4 font-display text-2xl font-semibold">Хадгалсан кинонууд тань бэлэн</h2>
        <p className="mt-2 text-sm leading-6 text-slate-300">
          Хадгалсан кинонуудаа нээгээд дараа нь юу үзэхээ сонгоорой.
        </p>
        <Link
          href="/watchlist"
          className="mt-5 inline-flex items-center gap-2 rounded-lg bg-gradient-to-r from-[#c9a227] to-[#e7c779] px-4 py-2.5 text-sm font-semibold text-[#17130b] transition hover:brightness-110"
        >
          Жагсаалт нээх <ArrowRight aria-hidden="true" className="h-4 w-4" />
        </Link>
      </article>

      <article className="rounded-2xl border border-[#263247] bg-[#111821] p-6 text-[#e9e2d3] shadow-lg shadow-black/20">
        <div className="flex items-center gap-3 text-[#e7c779]">
          <BookOpen aria-hidden="true" className="h-5 w-5" />
          <p className="text-xs font-semibold uppercase tracking-[0.2em]">Сургалтаа үргэлжлүүлэх</p>
        </div>
        <h2 className="mt-4 font-display text-2xl font-semibold">
          SceneChain ахицаа үргэлжлүүлээрэй
        </h2>
        <p className="mt-2 text-sm leading-6 text-slate-300">
          {account.loaded
            ? `Давтах ${savedItems} үгийн карт бэлэн байна.`
            : 'Кино үзэж англи үгийн сангаа нэмээрэй.'}
        </p>
        <Link
          href="/learning"
          className="mt-5 inline-flex items-center gap-2 rounded-lg border border-[#c9a227]/50 px-4 py-2.5 text-sm font-semibold text-[#f0d99e] transition hover:bg-[#c9a227]/10"
        >
          Сургалт руу орох <ArrowRight aria-hidden="true" className="h-4 w-4" />
        </Link>
      </article>
    </section>
  );
}

export function SceneChainPromo() {
  return (
    <section className="mx-auto max-w-6xl px-4 py-8">
      <div className="relative overflow-hidden rounded-3xl border border-[#c9a227]/35 bg-gradient-to-br from-[#151922] via-[#111821] to-[#0c1018] p-6 text-[#e9e2d3] shadow-[0_24px_70px_-35px_rgba(201,162,39,0.5)] sm:p-9">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-12 -top-20 h-64 w-64 rounded-full bg-[#c9a227]/10 blur-3xl"
        />
        <div className="relative flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
          <div className="max-w-2xl">
            <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.22em] text-[#e7c779]">
              <Sparkles aria-hidden="true" className="h-4 w-4" />
              SceneChain — англи хэл сурах
            </p>
            <h2 className="mt-3 font-display text-3xl font-semibold sm:text-4xl">
              Дуртай кинонуудаараа англи хэл сур.
            </h2>
            <p className="mt-3 text-sm leading-6 text-slate-300 sm:text-base">
              Киноны англи, монгол хадмалтай хамт үзэж, шинэ үгсээ хадгалаад өөрийн хурдаар
              давтаарай.
            </p>
          </div>
          <Link
            href="/learning"
            className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#c9a227] to-[#e7c779] px-5 py-3 text-sm font-bold text-[#17130b] transition hover:-translate-y-0.5 hover:brightness-110"
          >
            SceneChain үзэх <ArrowRight aria-hidden="true" className="h-4 w-4" />
          </Link>
        </div>
      </div>
    </section>
  );
}
