export function wordForm(word: string, sentence: string, offset?: number): 'verb' | 'noun' | '' {
  const start = offset ?? sentence.toLowerCase().indexOf(word.toLowerCase());
  if (start < 0) return '';
  const before = sentence.slice(0, start).trim();
  if (
    /\b(?:am|is|are|was|were|be|been|being|have|has|had|can|could|will|would|should|must|to)\s+(?:not\s+)?$/i.test(
      before + ' ',
    )
  )
    return 'verb';
  if (/\b(?:a|an|the|my|your|his|her|our|their)\s+$/i.test(before + ' ')) return 'noun';
  return '';
}
