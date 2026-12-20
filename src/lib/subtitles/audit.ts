import type { Cue } from '../learning/types';

// Structural checks for subtitle tracks. Cleaning only removes or reorders
// existing cues (ads, empties, exact repeats, impossible timings); it never
// writes dialogue or invents timestamps.

// Credits and ads that subtitle sites insert. Plain domain names are not
// matched: characters do say "Ancestry.com" in dialogue.
const PROMO =
  /(subtis|subt\.is|opensubtitles|subdivx|subdl|addic7ed|podnapisi|\byts\b|yify|subscene|subtitles?\s+(by|ripped|synced)|sync(ed)?\s*(&|and)\s*correct|www\.|https?:\/\/|[\w.+-]+@[\w-]+\.[\w.]+)/i;
const MOJIBAKE = /\uFFFD|Ð[\u0080-\u00BF]|Ñ[\u0080-\u00BF]|Ã[\u0080-\u00BF]/;
export const MAX_LINE_CHARS = 84;
export const MAX_LINES = 3;

export const plainCueText = (text: string) =>
  text
    .replace(/<[^>]*>/g, '')
    .replace(/\{\\[^}]*\}/g, '')
    .replace(/[ \t]+/g, ' ')
    .trim();

// Help-line cards belong to the film (e.g. end cards about crisis support).
const KEEP = /help\s?line|lifeline|crisis|suicide/i;

export const isPromoCue = (text: string) => {
  const plain = plainCueText(text);
  return PROMO.test(plain) && !KEEP.test(plain);
};

export type CueAudit = {
  total: number;
  empty: number;
  promo: number;
  duplicates: number;
  outOfOrder: number;
  overlaps: number;
  invalidTiming: number;
  tooLong: number;
  encoding: number;
};

function isRepeat(previous: Cue | undefined, cue: Cue) {
  return (
    previous !== undefined &&
    plainCueText(previous.text) === plainCueText(cue.text) &&
    cue.start - previous.end <= 0.05
  );
}

/** Count structural problems without changing anything. */
export function auditCues(cues: Cue[]): CueAudit {
  const audit: CueAudit = {
    total: cues.length,
    empty: 0,
    promo: 0,
    duplicates: 0,
    outOfOrder: 0,
    overlaps: 0,
    invalidTiming: 0,
    tooLong: 0,
    encoding: 0,
  };
  cues.forEach((cue, index) => {
    const previous = cues[index - 1];
    const text = plainCueText(cue.text);
    if (!text) audit.empty++;
    else if (isPromoCue(text)) audit.promo++;
    if (!(
      Number.isFinite(cue.start) &&
      Number.isFinite(cue.end) &&
      cue.end > cue.start &&
      cue.start >= 0
    ))
      audit.invalidTiming++;
    if (previous && cue.start < previous.start) audit.outOfOrder++;
    if (previous && cue.start < previous.end - 0.05 && cue.start >= previous.start)
      audit.overlaps++;
    if (isRepeat(previous, cue)) audit.duplicates++;
    const lines = text.split('\n');
    if (lines.length > MAX_LINES || lines.some((line) => line.length > MAX_LINE_CHARS))
      audit.tooLong++;
    if (MOJIBAKE.test(cue.text)) audit.encoding++;
  });
  return audit;
}

/**
 * Drop empty, advertising and impossible cues, put cues in time order and
 * merge exact back-to-back repeats (keeping the first start and last end).
 */
export function cleanCues(cues: Cue[]): Cue[] {
  const kept = cues
    .filter(
      (cue) =>
        Number.isFinite(cue.start) &&
        Number.isFinite(cue.end) &&
        cue.start >= 0 &&
        cue.end > cue.start &&
        plainCueText(cue.text) !== '' &&
        !isPromoCue(cue.text),
    )
    .map((cue, index) => ({ cue, index }))
    // Stable: equal starts keep their file order.
    .sort((a, b) => a.cue.start - b.cue.start || a.index - b.index)
    .map(({ cue }) => cue);
  const merged: Cue[] = [];
  for (const cue of kept) {
    const previous = merged[merged.length - 1];
    if (isRepeat(previous, cue))
      merged[merged.length - 1] = { ...previous, end: Math.max(previous.end, cue.end) };
    else merged.push(cue);
  }
  return merged;
}

/** Problems worth showing a reviewer (zero counts left out). */
export function auditSummary(audit: CueAudit): Partial<CueAudit> {
  return Object.fromEntries(
    Object.entries(audit).filter(([key, value]) => key === 'total' || value > 0),
  ) as Partial<CueAudit>;
}
