import 'server-only';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { gunzipSync } from 'node:zlib';
import { offlineWordLesson, type OfflineDictionary, type WordForm } from './offline-dictionary';

let dictionary: OfflineDictionary | undefined;
export function lookupOfflineWord(word: string, form: WordForm) {
  dictionary ??= JSON.parse(
    gunzipSync(readFileSync(join(process.cwd(), 'data/learning/dictionary.json.gz'))).toString(
      'utf8',
    ),
  ) as OfflineDictionary;
  if (dictionary.version !== 1) throw new Error('Unsupported dictionary version');
  return offlineWordLesson(word, dictionary, form);
}
