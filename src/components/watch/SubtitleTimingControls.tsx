'use client';
import { useState } from 'react';

export default function SubtitleTimingControls({
  provider,
  delay,
  onChange,
  error,
}: {
  provider: string;
  delay: number;
  onChange: (value: number) => void;
  error: string;
}) {
  const [draft, setDraft] = useState<number | null>(null);
  const value = draft ?? delay;
  const custom = ['vidsrc', 'embedmaster', 'hls'].includes(provider);
  return (
    <details
      id="watch-subtitle-timing"
      className="mt-3 rounded-xl border border-white/10 bg-white/[0.03] px-4 py-3 text-sm"
    >
      <summary className="w-fit cursor-pointer text-slate-300">Хадмалын цаг тааруулах</summary>
      <div className="mt-3 space-y-3">
        <p className="text-xs leading-5 text-slate-400">
          {custom
            ? 'Сайтаас сонгосон хадмал болон үг сурах хэсгийн цагийг хамт тааруулна.'
            : 'Үг сурах хэсгийн цагийг энд тааруулна. Видеон доторх хадмалын цагийг тухайн тоглуулагчийн хадмалын тохиргооноос өөрчилнө.'}
        </p>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={value >= 600}
            onClick={() => setDraft(Math.min(600, value + 0.5))}
            className="rounded-lg border border-white/15 px-3 py-2 text-xs disabled:opacity-40"
          >
            Хадмал эрт гарч байна
          </button>
          <button
            type="button"
            disabled={value <= -600}
            onClick={() => setDraft(Math.max(-600, value - 0.5))}
            className="rounded-lg border border-white/15 px-3 py-2 text-xs disabled:opacity-40"
          >
            Хадмал оройтож байна
          </button>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <label className="flex items-center gap-2 text-xs text-slate-400">
            Зөрүү (секунд)
            <input
              type="number"
              min={-600}
              max={600}
              step={0.5}
              value={value}
              onChange={(event) => {
                const next = event.target.valueAsNumber;
                if (Number.isFinite(next) && Math.abs(next) <= 600) setDraft(next);
              }}
              className="w-24 rounded-lg border border-white/15 bg-slate-900 px-2 py-2 text-white"
            />
          </label>
          <button
            type="button"
            onClick={() => {
              onChange(value);
              setDraft(null);
            }}
            className="rounded-lg bg-[#c9a227] px-3 py-2 text-xs font-semibold text-slate-950"
          >
            Хэрэглэх
          </button>
          <button
            type="button"
            onClick={() => {
              onChange(0);
              setDraft(null);
            }}
            className="text-xs text-slate-400"
          >
            Тэглэх
          </button>
        </div>
        <p className="text-xs text-slate-400">
          {value === 0
            ? 'Өөрчлөлтгүй.'
            : `Хадмал ${Math.abs(value)} секунд ${value > 0 ? 'хойшилно' : 'урагшилна'}.`}
        </p>
        {custom && provider !== 'hls' && (
          <p className="text-xs text-slate-500">Хэрэглэхэд тоглуулагч дахин ачаална.</p>
        )}
        {error && (
          <p role="status" className="text-xs text-amber-200">
            {error}
          </p>
        )}
      </div>
    </details>
  );
}
