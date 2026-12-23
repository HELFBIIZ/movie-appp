import { parseExistingVtt } from '../learning/movie.ts';
import { mongolianTimingProfile } from './mongolian-timing-profile.ts';
import { retimeVtt } from './caption-timing.ts';

export async function automaticBrowserMongolianTiming(slug: string, content: string) {
  const profile = mongolianTimingProfile(slug);
  if (!profile || !content) return content;
  const cues = parseExistingVtt(content).map(({ start, end, text }) => ({ start, end, text }));
  const bytes = await crypto.subtle.digest(
    'SHA-256',
    new TextEncoder().encode(JSON.stringify(cues)),
  );
  const fingerprint = Array.from(new Uint8Array(bytes), (byte) =>
    byte.toString(16).padStart(2, '0'),
  ).join('');
  return fingerprint === profile.fingerprint ? retimeVtt(content, profile.delay) : content;
}
