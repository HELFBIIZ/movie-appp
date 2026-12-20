import { REVIEW_DAYS } from './srs.ts';
import type { LearningItem } from './types.ts';

export type MasteryFilter = 'all' | 'due' | 'learning' | 'mastered';

/** 0–100: how far an item is through the review schedule. */
export const masteryPercent = (item: LearningItem) =>
  Math.round((100 * Math.min(item.stage, REVIEW_DAYS.length)) / REVIEW_DAYS.length);

export const isMastered = (item: LearningItem) => item.stage >= REVIEW_DAYS.length;

export function filterByMastery(items: LearningItem[], filter: MasteryFilter, now: number) {
  switch (filter) {
    case 'due':
      return items.filter((item) => item.dueAt <= now);
    case 'learning':
      return items.filter((item) => !isMastered(item));
    case 'mastered':
      return items.filter(isMastered);
    default:
      return items;
  }
}

export function masteryCounts(items: LearningItem[], now: number) {
  return {
    all: items.length,
    due: items.filter((item) => item.dueAt <= now).length,
    learning: items.filter((item) => !isMastered(item)).length,
    mastered: items.filter(isMastered).length,
  };
}

const csvCell = (value: string | number) => {
  const text = String(value ?? '');
  // Quote everything; neutralise spreadsheet formulas (=, +, -, @ at the start).
  const safe = /^[=+\-@]/.test(text) ? `'${text}` : text;
  return `"${safe.replace(/"/g, '""')}"`;
};

/** UTF-8 CSV (with BOM so spreadsheet apps read Cyrillic correctly). */
export function itemsToCsv(items: LearningItem[]) {
  const header = ['English', 'Монгол утга', 'Жишээ өгүүлбэр', 'Кино', 'Түвшин %', 'Хадгалсан'];
  const rows = items.map((item) => [
    item.word,
    item.meaning,
    item.example,
    item.movieId,
    masteryPercent(item),
    new Date(item.savedAt).toISOString().slice(0, 10),
  ]);
  return '\uFEFF' + [header, ...rows].map((row) => row.map(csvCell).join(',')).join('\r\n');
}
