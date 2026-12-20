// Title search that tolerates how Mongolian viewers type foreign titles:
// Cyrillic ("спайдермэн"), phonetic Latin ("spaidermen", "hari potter") or
// small typos. Titles in the catalog are stored in English/romanized form.

const CYRILLIC: Record<string, string> = {
  а: 'a',
  б: 'b',
  в: 'v',
  г: 'g',
  д: 'd',
  е: 'e',
  ё: 'yo',
  ж: 'j',
  з: 'z',
  и: 'i',
  й: 'i',
  к: 'k',
  л: 'l',
  м: 'm',
  н: 'n',
  о: 'o',
  ө: 'o',
  п: 'p',
  р: 'r',
  с: 's',
  т: 't',
  у: 'u',
  ү: 'u',
  ф: 'f',
  х: 'h',
  ц: 'ts',
  ч: 'ch',
  ш: 'sh',
  щ: 'sh',
  ъ: '',
  ы: 'i',
  ь: '',
  э: 'e',
  ю: 'yu',
  я: 'ya',
};

export function transliterate(value: string): string {
  return Array.from(value.toLocaleLowerCase('mn'), (char) => CYRILLIC[char] ?? char).join('');
}

/** Lowercase Latin letters and digits only, Cyrillic transliterated. */
export function plainSearchText(value: string): string {
  return transliterate(value)
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

// Sound-alike folding, then vowels dropped (except a leading one) and repeated
// letters collapsed: "spider-man", "spaidermen" and "спайдермэн" all → "spdrmn".
export function phoneticKey(value: string): string {
  const folded = plainSearchText(value)
    .replace(/\s+/g, '')
    .replace(/ph/g, 'f')
    .replace(/ck/g, 'k')
    .replace(/sch|tch|sh|ch/g, 'C')
    .replace(/kh/g, 'h')
    .replace(/th/g, 't')
    .replace(/ts|tz/g, 'Z')
    .replace(/c(?=[eiy])/g, 's')
    .replace(/[cq]/g, 'k')
    .replace(/x/g, 'ks')
    .replace(/w/g, 'v')
    .replace(/z/g, 's')
    .replace(/j/g, 'g')
    .replace(/y/g, 'i');
  if (!folded) return '';
  const head = folded[0];
  const tail = folded.slice(1).replace(/[aeiou]/g, '');
  return (head + tail).replace(/(.)\1+/g, '$1');
}

function withinOneEdit(a: string, b: string): boolean {
  if (Math.abs(a.length - b.length) > 1) return false;
  let i = 0;
  let j = 0;
  let edits = 0;
  while (i < a.length && j < b.length) {
    if (a[i] === b[j]) {
      i++;
      j++;
      continue;
    }
    if (++edits > 1) return false;
    if (a.length > b.length) i++;
    else if (b.length > a.length) j++;
    else {
      i++;
      j++;
    }
  }
  return edits + (a.length - i) + (b.length - j) <= 1;
}

export type SearchMatcher = (text: string) => boolean;
export type SearchScorer = (text: string) => number;

/**
 * 3 = the typed text appears as-is, 2 = sounds the same, 1 = one-letter typo,
 * 0 = no match. Build once per query.
 */
export function createTitleScorer(query: string): SearchScorer {
  const plain = plainSearchText(query);
  if (!plain) return () => 3;
  const compact = plain.replace(/\s+/g, '');
  const key = phoneticKey(query);
  return (text: string) => {
    const candidate = plainSearchText(text);
    if (candidate.includes(plain) || candidate.replace(/\s+/g, '').includes(compact)) return 3;
    // Phonetic matching only for queries long enough to be meaningful.
    if (key.length < 3) return 0;
    const target = phoneticKey(text);
    if (target.includes(key)) return 2;
    if (key.length < 5) return 0;
    for (let index = 0; index + key.length - 1 <= target.length; index++) {
      for (const size of [key.length - 1, key.length, key.length + 1]) {
        if (index + size <= target.length && withinOneEdit(key, target.slice(index, index + size)))
          return 1;
      }
    }
    return 0;
  };
}

export function createTitleMatcher(query: string): SearchMatcher {
  const score = createTitleScorer(query);
  return (text: string) => score(text) > 0;
}

/**
 * Keep only the strongest kind of match: typo-level matches are shown only
 * when nothing matches exactly or by sound ("spaidermen" should not also
 * list "Superman").
 */
export function bestMatches<T>(items: T[], score: (item: T) => number): T[] {
  const scored = items.map((item) => ({ item, value: score(item) })).filter((e) => e.value > 0);
  const strongest = scored.some((e) => e.value >= 2) ? 2 : 1;
  return scored.filter((e) => e.value >= strongest).map((e) => e.item);
}
