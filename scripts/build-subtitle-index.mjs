// Writes src/lib/catalog/mongolian-subtitles.json: which catalog slugs have a
// bundled Mongolian subtitle track ("full" ≥98% of cues translated, otherwise
// "partial"). The UI uses it for badges and the "Монгол хадмалтай" filter.
// Run after adding or regenerating files in data/subtitles:
//   node --experimental-strip-types scripts/build-subtitle-index.mjs
import fs from 'node:fs';
import path from 'node:path';
import { mongolianTrack } from '../src/lib/learning/captions.ts';

const dir = path.join(process.cwd(), 'data', 'subtitles');
const manifest = JSON.parse(fs.readFileSync(path.join(dir, 'manifest.json'), 'utf8'));
const aliases = JSON.parse(fs.readFileSync(path.join(dir, 'aliases.json'), 'utf8'));

const status = {};
for (const [slug, entry] of Object.entries(manifest)) {
  if (typeof entry?.file !== 'string') continue;
  const file = path.resolve(dir, entry.file);
  if (!file.startsWith(path.resolve(dir) + path.sep) || !fs.existsSync(file)) continue;
  const track = mongolianTrack(fs.readFileSync(file, 'utf8'));
  if (track) status[slug] = entry.partial || track.partial ? 'partial' : 'full';
}
for (const [alias, target] of Object.entries(aliases))
  if (typeof target === 'string' && status[target] && !status[alias])
    status[alias] = status[target];

const sorted = Object.fromEntries(Object.entries(status).sort(([a], [b]) => a.localeCompare(b)));
const out = path.join(process.cwd(), 'src', 'lib', 'catalog', 'mongolian-subtitles.json');
fs.writeFileSync(out, JSON.stringify(sorted, null, 2) + '\n');
const values = Object.values(sorted);
console.log(
  `${values.length} titles: ${values.filter((v) => v === 'full').length} full, ${values.filter((v) => v === 'partial').length} partial`,
);
