// Build-time only. No downloads or translation services are used at runtime for this data.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { createHash } from 'node:crypto';
import { gzipSync } from 'node:zlib';

const root = process.argv[2];
if (!root)
  throw new Error('Usage: node scripts/build-word-dictionary.mjs <verified-source-directory>');
const hashes = {
  'monwn.tsv': 'a09f9b8cc897dea1d774c780499979cf8ba99f0f7f7766f61d1901c4cb84be62',
  'wordnet.zip': 'cbda5ea6eef7f36a97a43d4a75f85e07fccbb4f23657d27b4ccbc93e2646ab59',
};
for (const [name, hash] of Object.entries(hashes)) {
  if (
    createHash('sha256')
      .update(readFileSync(join(root, name)))
      .digest('hex') !== hash
  )
    throw new Error(`Unexpected dictionary source: ${name}`);
}
const source = join(root, 'extracted', 'wordnet');
const index = Object.create(null);
const senses = Object.create(null);
const exceptions = Object.create(null);
const sourceFiles = {};
const expectedFiles = {
  'data.noun': '489f145e0f68877c0be5bd0eb4117adaaac52f38f6204eb8d85dbe2158b614cc',
  'index.noun': 'a490d99d93d017bf4822fe2f0ffa51fd73911ce271dc7535fade21f8814b5a04',
  'noun.exc': '2b5d675c380b39ecf595af9fa9d4e7feb1d58c643b0bff08c40ed5bfe41fab7a',
  'data.verb': '29cc96ed80c9f47d94fe75e332a9df80f4b1c737205f92d2f433d63c6da2ab51',
  'index.verb': 'c7c79b558d787f1e31c6f8b3eeadb8fcbb26a64545ecc1241e21d9b61f95ee8e',
  'verb.exc': 'dbbcf9a601b2d77e934e413b91d90e88ec7f933a8b77cfc00602a923b891b42c',
  'data.adj': 'f24b635368be441501c9b8001e9271fd3b30b203f00d91e332979e6f8fe35646',
  'index.adj': '42f58dda2c7cff66eb8fa55ba62e0a873a9b3f43c878e8201108f5dab6dcff28',
  'adj.exc': '8824cc24bbedd797b9702316b27f07cd4c2b76b629539f0a1276f03926758016',
  'data.adv': 'e66dbbda0e0359e41b7f225bff71dd0c263dc7c66c1b61abc9ba334973d92979',
  'index.adv': '6f5465ed5758fe9c8a2f7ec17b1300f3aa875756c70ff7cba162f7e71bcf88ea',
  'adv.exc': 'e7291461b629abfe63301bbe1998cee09fd575ed7107abd7ea9763adb05bf0a8',
};
function read(name) {
  const bytes = readFileSync(join(source, name));
  sourceFiles[name] = createHash('sha256').update(bytes).digest('hex');
  if (sourceFiles[name] !== expectedFiles[name])
    throw new Error(`Unexpected extracted source: ${name}`);
  return bytes.toString('utf8').split(/\r?\n/);
}
for (const [file, pos] of [
  ['noun', 'n'],
  ['verb', 'v'],
  ['adj', 'a'],
  ['adv', 'r'],
]) {
  for (const line of read(`data.${file}`)) {
    if (!/^\d/.test(line)) continue;
    const [fields, gloss] = line.split(' | ');
    const offset = fields.split(' ')[0];
    // Original English definitions; omit quoted examples, not invented translations.
    const definition = gloss?.split(/;\s*"/)[0]?.trim();
    if (!definition) throw new Error(`Missing definition: ${offset}-${pos}`);
    senses[`${offset}-${pos}`] = [definition, [], ''];
  }
  for (const line of read(`index.${file}`)) {
    if (!/^[a-z]/.test(line)) continue;
    const fields = line.trim().split(/\s+/);
    const word = fields[0].replaceAll('_', ' ');
    if (!/^[a-z]+(?:[' -][a-z]+)*$/.test(word)) continue;
    const count = Number(fields[2]);
    const ids = fields.slice(-count).map((offset) => `${offset}-${pos}`);
    if (ids.some((id) => !Object.hasOwn(senses, id))) throw new Error(`Broken index: ${word}`);
    (index[word] ??= {})[pos] = ids;
  }
  for (const line of read(`${file}.exc`)) {
    if (!line.trim()) continue;
    const [form, ...bases] = line
      .trim()
      .split(/\s+/)
      .map((word) => word.replaceAll('_', ' '));
    (exceptions[form] ??= {})[pos] = bases;
  }
}
let linked = 0;
for (const line of readFileSync(join(root, 'monwn.tsv'), 'utf8').split(/\r?\n/)) {
  const [rawId, field, rawValue] = line.split('\t');
  const id = rawId.replace(/-s$/, '-a');
  const sense = Object.hasOwn(senses, id) ? senses[id] : null;
  const value = rawValue?.normalize('NFC').trim();
  if (!sense || !value || !/[А-Яа-яӨөҮүЁё]/.test(value)) continue;
  if (field === 'mon:lemma' && !sense[1].includes(value)) {
    if (!sense[1].length) linked++;
    sense[1].push(value);
  } else if (field.startsWith('mon:def') && !sense[2]) sense[2] = value;
}
const output = 'data/learning';
mkdirSync(output, { recursive: true });
const compressed = gzipSync(JSON.stringify({ version: 1, index, senses, exceptions }), {
  level: 9,
});
writeFileSync(join(output, 'dictionary.json.gz'), compressed);
writeFileSync(join(output, 'WORDNET-LICENSE.txt'), readFileSync(join(source, 'LICENSE')));
writeFileSync(join(output, 'MONWN-LICENSE.txt'), readFileSync(join(root, 'MONWN-LICENSE.txt')));
const manifest = {
  version: 1,
  sources: {
    english: 'https://github.com/nltk/nltk_data/blob/gh-pages/packages/corpora/wordnet.zip',
    mongolian: 'https://github.com/kbatsuren/monwn',
    mongolianBlob: 'ef3e9bbd559f04dff58cc7eabcae3adda1e71ae8',
  },
  sourceSha256: hashes,
  extractedSha256: sourceFiles,
  artifactSha256: createHash('sha256').update(compressed).digest('hex'),
  words: Object.keys(index).length,
  senses: Object.keys(senses).length,
  mongolianSenses: linked,
  bytes: compressed.length,
};
writeFileSync(join(output, 'manifest.json'), JSON.stringify(manifest, null, 2) + '\n');
console.log(
  JSON.stringify({
    words: manifest.words,
    senses: manifest.senses,
    mongolianSenses: linked,
    bytes: compressed.length,
  }),
);
