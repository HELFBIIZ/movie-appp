'use client';

import { useCallback, useEffect, useState } from 'react';

type Row = {
  slug: string;
  title: string;
  status: string;
  origin: 'human' | 'machine';
  coverage: 'full' | 'partial';
  cues: number;
  source: string;
  issues: Record<string, number>;
  note: string | null;
  viewers: number;
};
type Data = { counts: Record<string, number>; total: number; items: Row[] };

const STATUS: Record<string, string> = {
  VERIFIED: 'Шалгагдсан',
  NEEDS_REVIEW: 'Шалгах хэрэгтэй',
  DRAFT_TRANSLATION: 'Машин орчуулгын ноорог',
};
const ISSUE: Record<string, string> = {
  promo: 'сурталчилгаа',
  duplicates: 'давхардал',
  overlaps: 'давхцал',
  tooLong: 'урт мөр',
  empty: 'хоосон',
  encoding: 'кодчилол',
  invalidTiming: 'буруу хугацаа',
  outOfOrder: 'дараалал',
};

// Review bundled subtitles. Ads, empties and repeats are already removed when a
// track is served; the counts show what the source file contained.
export default function AdminSubtitleReview() {
  const [status, setStatus] = useState('NEEDS_REVIEW');
  const [query, setQuery] = useState('');
  const [offset, setOffset] = useState(0);
  const [data, setData] = useState<Data | null>(null);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState('');

  const load = useCallback(async () => {
    const params = new URLSearchParams({ status, q: query, offset: String(offset) });
    const response = await fetch(`/api/admin/subtitle-reviews?${params}`, { cache: 'no-store' });
    if (!response.ok) throw new Error(String(response.status));
    return (await response.json()) as Data;
  }, [status, query, offset]);

  useEffect(() => {
    let current = true;
    const timer = setTimeout(() => {
      load()
        .then((value) => current && (setData(value), setError('')))
        .catch(() => current && setError('Жагсаалтыг ачаалж чадсангүй.'));
    }, 250);
    return () => {
      current = false;
      clearTimeout(timer);
    };
  }, [load]);

  async function decide(slug: string, next: string) {
    setSaving(slug);
    try {
      const response = await fetch('/api/admin/subtitle-reviews', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ slug, status: next }),
      });
      if (!response.ok) throw new Error();
      setData(await load());
    } catch {
      setError('Хадгалсангүй. Дахин оролдоно уу.');
    } finally {
      setSaving('');
    }
  }

  return (
    <details className="mt-6 rounded-2xl border border-white/10 p-5" open>
      <summary className="cursor-pointer font-semibold">Монгол хадмалын хяналт</summary>
      <p className="mt-3 text-sm text-slate-400">
        Машин орчуулга анхнаасаа «ноорог». Кинотой тулгаж үзсэний дараа л «Шалгагдсан» болгоно уу.
      </p>
      <div className="mt-4 flex flex-wrap gap-2 text-sm">
        {['NEEDS_REVIEW', 'DRAFT_TRANSLATION', 'VERIFIED', 'ALL'].map((value) => (
          <button
            key={value}
            type="button"
            onClick={() => (setStatus(value), setOffset(0))}
            className={`rounded-lg border px-3 py-1.5 ${status === value ? 'border-amber-300 text-amber-200' : 'border-white/15'}`}
          >
            {STATUS[value] ?? 'Бүгд'}
            {value !== 'ALL' && data ? ` (${data.counts[value] ?? 0})` : ''}
          </button>
        ))}
        <input
          type="search"
          aria-label="Хадмал хайх"
          placeholder="Киноны нэр…"
          value={query}
          onChange={(event) => (setQuery(event.target.value), setOffset(0))}
          className="min-w-40 flex-1 rounded-lg border border-white/15 bg-slate-950 px-3 py-1.5"
        />
      </div>
      {error && (
        <p role="alert" className="mt-3 text-sm text-red-300">
          {error}
        </p>
      )}
      {!data ? (
        <p className="mt-4 text-sm text-slate-400" role="status">
          Ачаалж байна…
        </p>
      ) : (
        <ul className="mt-4 divide-y divide-white/10 text-sm">
          {data.items.map((row) => (
            <li key={row.slug} className="flex flex-wrap items-center gap-3 py-3">
              <div className="min-w-0 flex-1">
                <a href={`/movie/${row.slug}`} className="font-medium hover:underline">
                  {row.title}
                </a>
                <p className="text-xs text-slate-400">
                  {STATUS[row.status]} · {row.origin === 'human' ? 'хүний' : 'машин'} ·{' '}
                  {row.coverage === 'full' ? 'бүтэн' : 'хэсэгчлэн'} · {row.cues} мөр · {row.source}
                  {row.viewers > 0 && ` · ${row.viewers} үзэгч`}
                </p>
                <p className="text-xs text-slate-500">
                  {Object.entries(row.issues)
                    .filter(([key]) => key !== 'total')
                    .map(([key, value]) => `${ISSUE[key] ?? key}: ${value}`)
                    .join(', ') || 'Бүтцийн алдаа олдсонгүй'}
                </p>
              </div>
              <select
                aria-label={`${row.title} — хадмалын төлөв`}
                value={row.status}
                disabled={saving === row.slug}
                onChange={(event) => decide(row.slug, event.target.value)}
                className="rounded-lg border border-white/15 bg-slate-950 px-2 py-1.5"
              >
                {Object.entries(STATUS).map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </select>
            </li>
          ))}
        </ul>
      )}
      {data && data.total > 50 && (
        <div className="mt-3 flex items-center gap-3 text-sm">
          <button
            type="button"
            disabled={offset === 0}
            onClick={() => setOffset((value) => Math.max(0, value - 50))}
            className="rounded-lg border border-white/15 px-3 py-1.5 disabled:opacity-40"
          >
            Өмнөх
          </button>
          <span className="text-slate-400">
            {offset + 1}–{Math.min(offset + 50, data.total)} / {data.total}
          </span>
          <button
            type="button"
            disabled={offset + 50 >= data.total}
            onClick={() => setOffset((value) => value + 50)}
            className="rounded-lg border border-white/15 px-3 py-1.5 disabled:opacity-40"
          >
            Дараах
          </button>
        </div>
      )}
    </details>
  );
}
