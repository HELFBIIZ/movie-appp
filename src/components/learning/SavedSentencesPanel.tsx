'use client';

import Link from 'next/link';
import { useState } from 'react';
import { Trash2, Volume2 } from 'lucide-react';
import { isDue } from '@/lib/learning/srs';
import { speakEnglish } from '@/lib/learning/speech';
import { masteryPercent } from '@/lib/learning/vocabulary';
import type { LearningItem } from '@/lib/learning/types';

// Saved subtitle sentences: list, listen (browser speech), recall practice
// (Mongolian → remember the English → self-check), all on the SRS schedule.
export default function SavedSentencesPanel({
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
  const [queue, setQueue] = useState<LearningItem[] | null>(null);
  const [index, setIndex] = useState(0);
  const [revealed, setRevealed] = useState(false);
  const [remembered, setRemembered] = useState(0);
  const due = items.filter((item) => isDue(item, now));

  if (!items.length)
    return (
      <p className="p-5 text-sm text-slate-400">
        Кино үзэж байхдаа хадмалын өгүүлбэрийг «Өгүүлбэр хадгалах» товчоор хадгална.
      </p>
    );

  if (queue) {
    const card = queue[index];
    if (!card)
      return (
        <div className="space-y-3 p-5" role="status">
          <p className="font-semibold text-amber-200">
            {queue.length} өгүүлбэрээс {remembered}-г нь санав.
          </p>
          <button
            type="button"
            onClick={() => setQueue(null)}
            className="rounded-lg border border-white/15 px-4 py-2 text-sm"
          >
            Дуусгах
          </button>
        </div>
      );
    const grade = (correct: boolean) => {
      onReview(card.id, correct);
      if (correct) setRemembered((value) => value + 1);
      setRevealed(false);
      setIndex((value) => value + 1);
    };
    return (
      <div className="space-y-4 p-5">
        <p className="text-xs text-slate-500">
          {index + 1} / {queue.length} · Англиар нь санаж хэлээд дараа нь шалгаарай.
        </p>
        <p className="text-lg leading-7" lang="mn">
          {card.meaning}
        </p>
        {revealed ? (
          <>
            <p className="rounded-xl bg-white/5 p-3 leading-7 text-amber-100" lang="en">
              {card.word}
            </p>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => grade(true)}
                className="rounded-lg bg-emerald-500/20 px-4 py-2 text-sm text-emerald-200"
              >
                Санасан
              </button>
              <button
                type="button"
                onClick={() => grade(false)}
                className="rounded-lg bg-rose-500/20 px-4 py-2 text-sm text-rose-200"
              >
                Санаагүй
              </button>
              <button
                type="button"
                onClick={() => speakEnglish(card.word)}
                className="rounded-lg border border-white/15 px-4 py-2 text-sm"
              >
                Сонсох
              </button>
            </div>
          </>
        ) : (
          <button
            type="button"
            onClick={() => setRevealed(true)}
            className="rounded-lg border border-amber-300/40 px-4 py-2 text-sm text-amber-200"
          >
            Англи өгүүлбэрийг харах
          </button>
        )}
      </div>
    );
  }

  return (
    <div className="p-3">
      <div className="mb-3 flex flex-wrap items-center gap-2 px-1 text-xs text-slate-400">
        <span>{items.length} өгүүлбэр</span>
        {due.length > 0 && (
          <button
            type="button"
            onClick={() => (setQueue(due.slice(0, 10)), setIndex(0), setRemembered(0))}
            className="ml-auto rounded-full border border-amber-300/40 px-3 py-1.5 text-amber-200"
          >
            {Math.min(due.length, 10)} өгүүлбэр давтах
          </button>
        )}
      </div>
      <ul aria-label="Хадгалсан өгүүлбэрүүд" className="max-h-[28rem] space-y-2 overflow-y-auto">
        {items.map((item) => (
          <li key={item.id} className="rounded-xl bg-white/5 p-4">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="leading-6 text-amber-100" lang="en">
                  {item.word}
                </p>
                <p className="mt-1 text-sm leading-6 text-slate-300" lang="mn">
                  {item.meaning}
                </p>
              </div>
              <div className="flex shrink-0 gap-1">
                <button
                  type="button"
                  onClick={() => speakEnglish(item.word)}
                  aria-label="Өгүүлбэрийг сонсох (компьютерын дуу)"
                  className="rounded-lg p-2 text-slate-400 hover:text-amber-200"
                >
                  <Volume2 size={14} aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => onRemove(item.id)}
                  aria-label="Өгүүлбэрийг устгах"
                  className="rounded-lg p-2 text-slate-500 hover:text-rose-300"
                >
                  <Trash2 size={14} aria-hidden="true" />
                </button>
              </div>
            </div>
            <div className="mt-3 flex items-center justify-between gap-3 text-xs text-slate-500">
              <Link href={`/watch/${item.movieId}?learn=1`} className="text-amber-200/80 underline">
                Кинондоо буцах
              </Link>
              <span>Цээжилсэн {masteryPercent(item)}%</span>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
