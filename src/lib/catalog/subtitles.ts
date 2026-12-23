import status from './mongolian-subtitles.json' with { type: 'json' };
import { canonicalSlug } from './identity.ts';

export type MongolianSubtitleStatus = 'full' | 'partial' | 'none';
const INDEX: Record<string, string> = status;

/** Bundled Mongolian subtitle availability (scripts/build-subtitle-index.mjs). */
export function mongolianSubtitleStatus(slug: string): MongolianSubtitleStatus {
  const value = INDEX[canonicalSlug(slug)] ?? INDEX[slug];
  return value === 'full' || value === 'partial' ? value : 'none';
}
