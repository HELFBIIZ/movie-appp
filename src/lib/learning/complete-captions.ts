import { reviewedCaptionPhrases } from './reviewed-caption-phrases.ts';
import { hasMongolianMeaning } from './sentence-text.ts';
import { plainText } from './vtt.ts';

// Return null for anything outside the reviewed phrase list. No substring
// replacements, ordinal alignment, guessed names or automatic model output.
export function reviewedCaption(text: string): string | null {
  const plain = plainText(text);
  if (!plain || hasMongolianMeaning(plain)) return null;
  if (Object.hasOwn(reviewedCaptionPhrases, plain)) return reviewedCaptionPhrases[plain];
  const lines = plain.split('\n');
  if (lines.length < 2) return null;
  const translated = lines.map((line) => {
    const match = /^(\s*[-–—]\s*)?(.+?)\s*$/.exec(line);
    if (!match || !Object.hasOwn(reviewedCaptionPhrases, match[2])) return null;
    return `${match[1] ?? ''}${reviewedCaptionPhrases[match[2]]}`;
  });
  return translated.every((line) => line !== null) ? translated.join('\n') : null;
}

export function completeReviewedCaptions(input: string) {
  const normalized = input
    .replace(/^\uFEFF/, '')
    .replace(/\r\n?/g, '\n')
    .replace(
      /\n(\d+)\n(?=\d{2,}:\d{2}:\d{2}\.\d{3}\s+-->\s+\d{2,}:\d{2}:\d{2}\.\d{3})/g,
      '\n\n$1\n',
    );
  let completed = 0;
  const blocks = normalized.split(/\n[\t ]*\n/).map((block, index) => {
    if (!index || /^(NOTE|STYLE|REGION)(?:\s|$)/.test(block)) return block;
    const lines = block.trim().split('\n');
    const timing = lines.findIndex((line) => line.includes('-->'));
    if (timing < 0 || timing > 1) return block;
    const translated = reviewedCaption(lines.slice(timing + 1).join('\n'));
    if (!translated) return block;
    completed++;
    return [...lines.slice(0, timing + 1), translated].join('\n');
  });
  // Keep the original byte-for-byte when this revision has nothing to repair.
  return { content: completed ? blocks.join('\n\n') : input, completed };
}
