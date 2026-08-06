import type { TranslatorConfig } from './config';

const LANG_MAP: Record<string, string> = {
  en: 'English',
  zh: 'Chinese',
  ja: 'Japanese',
  ko: 'Korean',
  fr: 'French',
  de: 'German',
  es: 'Spanish',
  ru: 'Russian',
};

export async function translateText(
  text: string,
  config: TranslatorConfig,
): Promise<string> {
  const sourceLang = LANG_MAP[config.sourceLang] ?? config.sourceLang;
  const targetLang = LANG_MAP[config.targetLang] ?? config.targetLang;

  const systemPrompt = `You are a professional translator. Translate the following text from ${sourceLang} to ${targetLang}. Return ONLY the translation, no explanations.`;

  const response = await fetch(config.apiUrl, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${config.apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      model: config.model,
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: text },
      ],
    }),
  });

  if (!response.ok) {
    throw new Error(`LLM API error: ${response.status} ${response.statusText}`);
  }

  const data = await response.json();
  return data.choices[0].message.content.trim();
}

export async function translateBatch(
  texts: string[],
  config: TranslatorConfig,
): Promise<string[]> {
  const sourceLang = LANG_MAP[config.sourceLang] ?? config.sourceLang;
  const targetLang = LANG_MAP[config.targetLang] ?? config.targetLang;

  const systemPrompt = `You are a professional translator. Translate the following texts from ${sourceLang} to ${targetLang}. Each text is separated by a line containing only "---". Return ONLY the translations in the same order, separated by "---". No explanations.`;
  const userContent = texts.join('\n---\n');

  const response = await fetch(config.apiUrl, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${config.apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      model: config.model,
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userContent },
      ],
    }),
  });

  if (!response.ok) {
    throw new Error(`LLM API error: ${response.status} ${response.statusText}`);
  }

  const data = await response.json();
  const content = data.choices[0].message.content.trim();
  return content.split('\n---\n').map((s: string) => s.trim());
}
