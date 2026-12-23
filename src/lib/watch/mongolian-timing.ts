import { createHash } from 'node:crypto';
import { parseExistingVtt } from '../learning/movie.ts';
import { retimeVtt } from './caption-timing.ts';
import { mongolianTimingProfile } from './mongolian-timing-profile.ts';

// Exact cue identity prevents this correction being applied to a different
// release, a replacement upload, or a file that has already been corrected.
export function automaticMongolianTiming(slug: string, content: string) {
  const profile = mongolianTimingProfile(slug);
  if (!profile || !content) return { content, delay: 0 };
  const cues = parseExistingVtt(content).map(({ start, end, text }) => ({ start, end, text }));
  const fingerprint = createHash('sha256').update(JSON.stringify(cues)).digest('hex');
  if (fingerprint !== profile.fingerprint) return { content, delay: 0 };
  return { content: retimeVtt(content, profile.delay), delay: profile.delay };
}
