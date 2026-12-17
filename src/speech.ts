/** Prononciation par la voix de synthèse allemande de l'appareil (identifiée comme telle dans l'app). */
let voice: SpeechSynthesisVoice | null | undefined;

function pickVoice(): SpeechSynthesisVoice | null {
  if (!('speechSynthesis' in window)) return null;
  const vs = speechSynthesis.getVoices().filter((v) => v.lang.toLowerCase().startsWith('de'));
  return vs.find((v) => /de-DE/i.test(v.lang) && v.localService) ?? vs.find((v) => /de-DE/i.test(v.lang)) ?? vs[0] ?? null;
}
if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
  speechSynthesis.onvoiceschanged = () => { voice = pickVoice(); };
}

export const canSpeak = () => typeof window !== 'undefined' && 'speechSynthesis' in window;

export function speak(text: string, rate = 0.9) {
  if (!canSpeak() || !text) return;
  if (voice === undefined) voice = pickVoice();
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text.replace(/\s*\(.*?\)\s*/g, ' ').replace(/[·/]/g, ', '));
  u.lang = 'de-DE';
  if (voice) u.voice = voice;
  u.rate = rate;
  speechSynthesis.speak(u);
}
