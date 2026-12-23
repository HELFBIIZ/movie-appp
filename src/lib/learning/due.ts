// Counts saved words that are due for review, straight from this device's
// storage (no network), for the "words to review today" reminder.
type Item = { id?: unknown; kind?: unknown; dueAt?: unknown };

function itemsFrom(value: unknown): Item[] {
  if (!value || typeof value !== 'object') return [];
  const record = value as { items?: unknown; progress?: unknown; snapshot?: unknown };
  if (Array.isArray(record.items)) return record.items as Item[];
  return itemsFrom(record.progress ?? record.snapshot);
}

/** keys: storage keys to read; read: returns the stored string or null. */
export function countDueWords(keys: string[], read: (key: string) => string | null, now: number) {
  const due = new Set<string>();
  for (const key of keys) {
    let parsed: unknown;
    try {
      parsed = JSON.parse(read(key) ?? 'null');
    } catch {
      continue;
    }
    for (const item of itemsFrom(parsed))
      if (item.kind === 'word' && typeof item.dueAt === 'number' && item.dueAt <= now)
        due.add(String(item.id));
  }
  return due.size;
}

export const REMINDER_OFF_KEY = 'vxnta.reminder.off';
export const REMINDER_DAY_KEY = 'vxnta.reminder.day';
