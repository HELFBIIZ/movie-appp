// Replace catalog image URLs known to be dead (HTTP 404, listed in
// data/dead-catalog-art.json) so pages stop requesting them. Posters fall
// back to the VXNTA placeholder; banners fall back to the title's own poster
// when that still works.
//   node scripts/replace-broken-art.mjs
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';

export const FALLBACK_ART = '/posters/vxnta-fallback.svg';
export const CATALOG_ART_FILES = [
  'src/lib/kdrama-posters.json',
  'src/lib/kdramas.json',
  'src/lib/movies.generated.json',
  'src/lib/western.json',
];

/** Mutates node in place; returns how many references were replaced. */
export function replaceDeadArt(node, dead) {
  let changed = 0;
  const isDead = (value) => typeof value === 'string' && Object.hasOwn(dead, value);
  const walk = (item) => {
    if (Array.isArray(item)) return item.forEach(walk);
    if (!item || typeof item !== 'object') return;
    for (const [key, value] of Object.entries(item)) {
      if (isDead(value)) {
        const poster = typeof item.poster === 'string' && !isDead(item.poster) ? item.poster : null;
        item[key] =
          dead[value] || (/banner|backdrop|background/i.test(key) && poster) || FALLBACK_ART;
        changed++;
      } else walk(value);
    }
  };
  walk(node);
  return changed;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const dead = JSON.parse(fs.readFileSync('data/dead-catalog-art.json', 'utf8'));
  let total = 0;
  for (const file of CATALOG_ART_FILES) {
    const data = JSON.parse(fs.readFileSync(file, 'utf8'));
    const changed = replaceDeadArt(data, dead);
    if (changed) fs.writeFileSync(file, JSON.stringify(data, null, 2) + '\n');
    total += changed;
  }
  console.log(`${total} dead image references replaced`);
}
