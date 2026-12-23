import type { WordLesson } from './teaching.ts';
import { normalizeWord } from './teaching.ts';

type Pos = 'n' | 'v' | 'a' | 'r';
export type WordForm = 'verb' | 'noun' | '';
export type OfflineDictionary = {
  version: number;
  index: Record<string, Partial<Record<Pos, string[]>>>;
  senses: Record<string, [definition: string, meanings: string[], mongolianDefinition: string]>;
  exceptions: Record<string, Partial<Record<Pos, string[]>>>;
};
function own<T>(record: Record<string, T>, key: string): T | undefined {
  return Object.hasOwn(record, key) ? record[key] : undefined;
}
function roots(word: string, pos: Pos, data: OfflineDictionary): string[] {
  const candidates = [word, ...(own(data.exceptions, word)?.[pos] ?? [])];
  const rules: Array<[RegExp, string[]]> =
    pos === 'v'
      ? [
          [/ies$/, ['y']],
          [/ied$/, ['y']],
          [/es$/, ['e', '']],
          [/s$/, ['']],
          [/ed$/, ['e', '']],
          [/ing$/, ['e', '']],
        ]
      : pos === 'n'
        ? [
            [/ies$/, ['y']],
            [/ves$/, ['f', 'fe']],
            [/men$/, ['man']],
            [/es$/, ['', 'e']],
            [/s$/, ['']],
          ]
        : pos === 'a'
          ? [
              [/est$/, ['', 'e']],
              [/er$/, ['', 'e']],
            ]
          : [];
  for (const [ending, replacements] of rules) {
    if (!ending.test(word)) continue;
    for (const replacement of replacements) candidates.push(word.replace(ending, replacement));
    if (pos === 'v' || pos === 'a') {
      const stem = word.replace(ending, '');
      if (/([b-df-hj-np-tv-z])\1$/.test(stem)) candidates.push(stem.slice(0, -1));
    }
  }
  return [...new Set(candidates)].filter((candidate) => !!own(data.index, candidate)?.[pos]);
}
export function offlineWordLesson(
  input: string,
  data: OfflineDictionary,
  form: WordForm = '',
): WordLesson | null {
  const word = normalizeWord(input);
  if (!/^[a-z]+(?:[' -][a-z]+)*$/.test(word) || word.length > 80) return null;
  const order: Pos[] =
    form === 'verb' || (!form && /(?:ed|ing)$/.test(word))
      ? ['v', 'a', 'n', 'r']
      : ['n', 'v', 'a', 'r'];
  for (const pos of order) {
    const base = roots(word, pos, data)[0];
    if (!base) continue;
    const id = own(data.index, base)?.[pos]?.[0];
    const sense = id ? own(data.senses, id) : undefined;
    if (!sense) continue;
    const formTip = base !== word ? `${base} — үгийн үндсэн хэлбэр.` : '';
    return {
      word,
      baseWord: base,
      meaning: sense[1].slice(0, 3).join('; '),
      definition: sense[0],
      tip: [formTip, sense[2] || 'Өгүүлбэрээс хамааран утга нь өөр байж болно.']
        .filter(Boolean)
        .join(' '),
      example: '',
      translation: '',
      contextual: false,
      source: 'wordnet',
    };
  }
  return null;
}

// A provider outage must not discard an available dictionary definition.
export async function withWordFallback(
  offline: WordLesson | null,
  translate: () => Promise<WordLesson | null>,
): Promise<WordLesson | null> {
  if (offline?.meaning) return offline;
  try {
    const translated = await translate();
    return translated
      ? { ...translated, baseWord: offline?.baseWord, definition: offline?.definition }
      : offline;
  } catch {
    return offline;
  }
}
