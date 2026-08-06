let speaking = false;

const LANG_BCP47: Record<string, string> = {
  en: 'en-US',
  zh: 'zh-CN',
  ja: 'ja-JP',
  ko: 'ko-KR',
  fr: 'fr-FR',
  de: 'de-DE',
  es: 'es-ES',
  ru: 'ru-RU',
};

export function mapLang(lang: string): string {
  return LANG_BCP47[lang] ?? lang;
}

export interface SpeakOptions {
  lang?: string;
  rate?: number;
  onEnd?: () => void;
}

export function speak(text: string, options?: SpeakOptions): void {
  const utterance = new SpeechSynthesisUtterance(text);
  if (options?.lang) utterance.lang = options.lang;
  if (options?.rate !== undefined) utterance.rate = options.rate;
  utterance.onend = () => {
    speaking = false;
    options?.onEnd?.();
  };
  utterance.onerror = () => {
    speaking = false;
    options?.onEnd?.();
  };
  speaking = true;
  speechSynthesis.speak(utterance);
}

export function stop(): void {
  speaking = false;
  speechSynthesis.cancel();
}

export function isSpeaking(): boolean {
  return speaking;
}
