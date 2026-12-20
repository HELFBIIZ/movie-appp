'use client';
import { useState } from 'react';
import { Download, Trash2, Volume2 } from 'lucide-react';
import { isDue } from '@/lib/learning/srs';
import type { LearningItem } from '@/lib/learning/types';
import RecallPractice from './RecallPractice';
import {
  filterByMastery,
  itemsToCsv,
  masteryCounts,
  masteryPercent,
  type MasteryFilter,
} from '@/lib/learning/vocabulary';
import { speakEnglish } from '@/lib/learning/speech';

const FILTERS: [MasteryFilter, string][] = [
  ['all', 'Бүгд'],
  ['due', 'Давтах'],
  ['learning', 'Сурч буй'],
  ['mastered', 'Цээжилсэн'],
];

function downloadCsv(items: LearningItem[]) {
  const url = URL.createObjectURL(
    new Blob([itemsToCsv(items)], { type: 'text/csv;charset=utf-8' }),
  );
  const link = Object.assign(document.createElement('a'), { href: url, download: 'vxnta-ugs.csv' });
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export default function VocabularyPanel({
  items,
  now,
  onReview,
  onRemove,
}: {
  items: LearningItem[];
  now: number;
  onReview: (id: string, correct: boolean) => boolean;
  onRemove: (id: string) => void;
}) {
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState<LearningItem | null>(null);
  const [filter, setFilter] = useState<MasteryFilter>('all');
  if (selected)
    return (
      <div>
        <button
          type="button"
          onClick={() => setSelected(null)}
          className="px-4 pt-4 text-xs text-amber-200"
        >
          ← Миний үг
        </button>
        <RecallPractice
          key={selected.id}
          items={[selected]}
          onReview={onReview}
          onDone={() => setSelected(null)}
        />
      </div>
    );
  const search = query.toLocaleLowerCase('mn-MN').trim();
  const counts = masteryCounts(items, now);
  const words = filterByMastery(items, filter, now).filter((item) =>
    `${item.word} ${item.meaning}`.toLocaleLowerCase('mn-MN').includes(search),
  );
  if (!items.length)
    return (
      <p className="p-5 text-sm text-slate-400">
        Хадмалаас үг сонгоод «Энэ үгийг суръя» дарахад энд хадгалагдана.
      </p>
    );
  return (
    <div className="p-3">
      <div className="mb-3 flex flex-wrap items-center gap-2 text-xs">
        {FILTERS.map(([value, label]) => (
          <button
            key={value}
            type="button"
            aria-pressed={filter === value}
            onClick={() => setFilter(value)}
            className={`rounded-full border px-3 py-1.5 ${filter === value ? 'border-amber-300 text-amber-200' : 'border-white/10 text-slate-400'}`}
          >
            {label} {counts[value]}
          </button>
        ))}
        <button
          type="button"
          onClick={() => downloadCsv(items)}
          className="ml-auto inline-flex items-center gap-1 rounded-full border border-white/10 px-3 py-1.5 text-slate-400 hover:text-amber-200"
        >
          <Download size={12} aria-hidden="true" /> CSV татах
        </button>
      </div>
      {items.length > 5 && (
        <input
          aria-label="Үг хайх"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Үгээ хайх…"
          className="mb-3 w-full rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-sm"
        />
      )}
      <ul aria-label="Хадгалсан үгс" className="max-h-[28rem] space-y-2 overflow-y-auto">
        {words.map((item) => (
          <li key={item.id} className="rounded-xl bg-white/5 p-4">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="flex items-center gap-2 break-words font-semibold text-amber-200">
                  <span lang="en">{item.word}</span>
                  <button
                    type="button"
                    onClick={() => speakEnglish(item.word)}
                    aria-label={`${item.word} — дуудлага сонсох`}
                    className="rounded p-1 text-slate-400 hover:text-amber-200"
                  >
                    <Volume2 size={14} aria-hidden="true" />
                  </button>
                </p>
                <p className="mt-1 text-sm leading-6 text-slate-300" lang="mn">
                  {item.meaning}
                </p>
              </div>
              <button
                type="button"
                onClick={() => onRemove(item.id)}
                aria-label={`${item.word} — устгах`}
                className="rounded-lg p-2 text-slate-500 hover:text-rose-300"
              >
                <Trash2 size={14} />
              </button>
            </div>
            <div
              className="mt-3 h-1 overflow-hidden rounded-full bg-white/10"
              role="progressbar"
              aria-label={`${item.word} — цээжилсэн түвшин`}
              aria-valuenow={masteryPercent(item)}
              aria-valuemin={0}
              aria-valuemax={100}
            >
              <div
                className="h-full bg-amber-400/70"
                style={{ width: `${masteryPercent(item)}%` }}
              />
            </div>
            <div className="mt-3 flex items-center justify-between gap-3 text-xs text-slate-500">
              <details>
                <summary className="w-fit cursor-pointer">Өгүүлбэрийг харах</summary>
                <p className="mt-2 leading-6 text-slate-400" lang="en">
                  {item.example}
                </p>
                {item.context && (
                  <p className="mt-1 leading-6" lang="mn">
                    {item.context}
                  </p>
                )}
              </details>
              {isDue(item, now) ? (
                <button
                  type="button"
                  onClick={() => setSelected(item)}
                  className="shrink-0 rounded-lg border border-amber-400/25 px-3 py-2 text-amber-200"
                >
                  Давтах
                </button>
              ) : (
                <span className="shrink-0">
                  {new Date(item.dueAt).toLocaleDateString('mn-MN', {
                    month: 'numeric',
                    day: 'numeric',
                  })}
                  -нд давтана
                </span>
              )}
            </div>
          </li>
        ))}
      </ul>
      {!words.length && <p className="p-4 text-sm text-slate-400">Таарах үг олдсонгүй.</p>}
    </div>
  );
}
