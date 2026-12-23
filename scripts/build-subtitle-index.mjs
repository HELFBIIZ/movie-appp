// Audits every bundled subtitle and writes two indexes:
//  - src/lib/catalog/mongolian-subtitles.json  slug → "full" | "partial" (badges, filter)
//  - src/lib/catalog/subtitle-status.json      slug → status, source and audit counts
// Status rules (nothing is marked VERIFIED here; only an admin review can):
//  - machine translation EN → MN            → DRAFT_TRANSLATION
//  - human-made Mongolian file (OpenSubtitles) → NEEDS_REVIEW
//  - file with structural problems           → NEEDS_REVIEW
// Titles without a bundled Mongolian file are MISSING_MONGOLIAN at runtime.
// Run after adding or regenerating files in data/subtitles:
//   node --experimental-strip-types scripts/build-subtitle-index.mjs
import fs from 'node:fs';
import path from 'node:path';
import { mongolianTrack } from '../src/lib/learning/captions.ts';
import { parseExistingVtt } from '../src/lib/learning/movie.ts';
import { auditCues, auditSummary } from '../src/lib/subtitles/audit.ts';

const dir = path.join(process.cwd(), 'data', 'subtitles');
const manifest = JSON.parse(fs.readFileSync(path.join(dir, 'manifest.json'), 'utf8'));
const aliases = JSON.parse(fs.readFileSync(path.join(dir, 'aliases.json'), 'utf8'));

const coverage = {};
const status = {};
for (const [slug, entry] of Object.entries(manifest)) {
  if (typeof entry?.file !== 'string') continue;
  const file = path.resolve(dir, entry.file);
  if (!file.startsWith(path.resolve(dir) + path.sep) || !fs.existsSync(file)) continue;
  const text = fs.readFileSync(file, 'utf8');
  const track = mongolianTrack(text);
  if (!track) continue;
  coverage[slug] = entry.partial || track.partial ? 'partial' : 'full';
  const audit = auditCues(parseExistingVtt(text));
  const humanMade = entry.language === 'mn' && /native/i.test(entry.sourceDetail ?? '');
  // Ads/empties/repeats are removed when served; timing and encoding faults are not.
  const serious = audit.invalidTiming + audit.outOfOrder + audit.encoding;
  status[slug] = {
    status: humanMade || serious > 0 ? 'NEEDS_REVIEW' : 'DRAFT_TRANSLATION',
    origin: humanMade ? 'human' : 'machine',
    source: entry.sourceDetail || entry.source || 'unknown',
    coverage: coverage[slug],
    cues: track.cueCount,
    issues: auditSummary(audit),
  };
}
for (const [alias, target] of Object.entries(aliases)) {
  if (typeof target !== 'string' || !status[target]) continue;
  coverage[alias] ??= coverage[target];
  status[alias] ??= status[target];
}

const sorted = (object) =>
  Object.fromEntries(Object.entries(object).sort(([a], [b]) => a.localeCompare(b)));
const out = (name) => path.join(process.cwd(), 'src', 'lib', 'catalog', name);
fs.writeFileSync(out('mongolian-subtitles.json'), JSON.stringify(sorted(coverage), null, 2) + '\n');
fs.writeFileSync(out('subtitle-status.json'), JSON.stringify(sorted(status), null, 2) + '\n');
const values = Object.values(status);
const count = (key, value) => values.filter((item) => item[key] === value).length;
const issues = values.reduce((sum, item) => {
  for (const [key, value] of Object.entries(item.issues))
    if (key !== 'total') sum[key] = (sum[key] ?? 0) + value;
  return sum;
}, {});
console.log(
  `${values.length} titles: ${count('coverage', 'full')} full, ${count('coverage', 'partial')} partial;`,
  `${count('status', 'DRAFT_TRANSLATION')} draft, ${count('status', 'NEEDS_REVIEW')} needs review;`,
  `${count('origin', 'human')} human-made`,
);
console.log('issues found (cue counts):', issues);
