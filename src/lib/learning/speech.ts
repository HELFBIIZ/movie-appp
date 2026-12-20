// Pronunciation through the browser's built-in speech synthesis (no network,
// no API key). Returns false where the browser has no English voice support.
export function canSpeak() {
  return typeof window !== 'undefined' && 'speechSynthesis' in window;
}

export function speakEnglish(text: string, rate = 0.9): boolean {
  if (!canSpeak() || !text.trim()) return false;
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = 'en-US';
  utterance.rate = rate;
  const voice = window.speechSynthesis
    .getVoices()
    .find((candidate) => candidate.lang?.toLowerCase().startsWith('en'));
  if (voice) utterance.voice = voice;
  window.speechSynthesis.cancel();
  window.speechSynthesis.speak(utterance);
  return true;
}
