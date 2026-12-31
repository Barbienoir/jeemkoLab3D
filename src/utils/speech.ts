import type { Lang } from '../i18n/lang';

interface Recognition {
  lang: string;
  onresult: (e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void;
  onend: () => void;
  onerror: () => void;
  start: () => void;
}

/** Lance la dictée du navigateur. Renvoie false si elle n’existe pas. */
export function listen(lang: Lang, onText: (t: string) => void, onEnd: () => void): boolean {
  const w = window as unknown as Record<'SpeechRecognition' | 'webkitSpeechRecognition', (new () => Recognition) | undefined>;
  const SR = w.SpeechRecognition || w.webkitSpeechRecognition;
  if (!SR) return false;
  try {
    const r = new SR();
    r.lang = lang === 'en' ? 'en-US' : 'fr-FR';
    r.onresult = (e) => onText(e.results[0][0].transcript.trim());
    r.onend = onEnd;
    r.onerror = onEnd;
    r.start();
    return true;
  } catch {
    return false;
  }
}
