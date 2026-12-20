import { parseCues, buildVtt } from '../subtitles-format.ts';
import { parseTimestamp } from '../learning/vtt.ts';

export const MAX_CAPTION_OFFSET = 1200;
export function validCaptionOffset(value: unknown): value is number {
  return (
    typeof value === 'number' && Number.isFinite(value) && Math.abs(value) <= MAX_CAPTION_OFFSET
  );
}
export function readCaptionOffset(url: string): number | null {
  const query = new URL(url).searchParams;
  if (query.getAll('offset').length > 1) return null;
  const value = query.get('offset');
  if (value === null) return 0;
  if (!/^-?\d{1,4}(?:\.\d{1,3})?$/.test(value)) return null;
  const offset = Number(value);
  return validCaptionOffset(offset) ? offset : null;
}
function clock(seconds: number) {
  const ms = Math.round(Math.max(0, seconds) * 1000);
  return `${String(Math.floor(ms / 3600000)).padStart(2, '0')}:${String(Math.floor(ms / 60000) % 60).padStart(2, '0')}:${String(Math.floor(ms / 1000) % 60).padStart(2, '0')}.${String(ms % 1000).padStart(3, '0')}`;
}
// Positive offsets delay captions. Keep cue text, ids, settings and gaps; never
// stretch a film or infer its cut from TMDB metadata or subtitle cue counts.
export function retimeVtt(content: string, offset: number): string {
  if (!validCaptionOffset(offset)) throw new Error('INVALID_CAPTION_OFFSET');
  if (offset === 0) return content;
  return buildVtt(
    parseCues(content).flatMap((cue) => {
      const times = /^(\S+)\s+-->\s+(\S+)(.*)$/.exec(cue.timing);
      if (!times) return [];
      const start = parseTimestamp(times[1].replace(',', '.'));
      const end = parseTimestamp(times[2].replace(',', '.'));
      if (start === null || end === null || end <= start || end + offset <= 0) return [];
      return [{ ...cue, timing: `${clock(start + offset)} --> ${clock(end + offset)}${times[3]}` }];
    }),
  );
}

export function timedCaptionUrl(input: string, offset: number, origin: string): string | null {
  if (!validCaptionOffset(offset)) return null;
  try {
    const url = new URL(input, origin);
    if (
      url.origin !== origin ||
      url.search ||
      url.hash ||
      url.username ||
      url.password ||
      !/^\/api\/subtitles\/(?:(?:source|translated)\/[a-f0-9-]{36}|mongolian\/[a-zA-Z0-9-]+)$/.test(
        url.pathname,
      )
    )
      return null;
    // Providers that accept external files require a .vtt path and CORS headers.
    url.pathname += '.vtt';
    if (offset !== 0) url.searchParams.set('offset', String(Math.round(offset * 1000) / 1000));
    if (url.pathname === '/api/subtitles/mongolian/spider-man-brand-new-day.vtt')
      url.searchParams.set('rev', 'mn62-v1');
    return url.href;
  } catch {
    return null;
  }
}

// v2: delays saved before server-side release corrections existed are not
// restored, so they cannot stack on top of those corrections.
export function captionTimingKey(subtitleKey: string, provider: string, variant = 0) {
  return `vxnta.caption-timing.v2:${subtitleKey}:${provider}:${variant}`;
}
