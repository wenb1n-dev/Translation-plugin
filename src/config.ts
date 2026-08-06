export interface TranslatorConfig {
  apiKey: string;
  apiUrl: string;
  model: string;
  sourceLang: string;
  targetLang: string;
}

const STORAGE_KEY = 'translator_config';

export function getDefaultConfig(): TranslatorConfig {
  return {
    apiKey: '',
    apiUrl: 'https://api.openai.com/v1/chat/completions',
    model: 'gpt-4o-mini',
    sourceLang: 'en',
    targetLang: 'zh',
  };
}

export async function getConfig(): Promise<TranslatorConfig> {
  const result = await chrome.storage.local.get(STORAGE_KEY);
  const saved = result[STORAGE_KEY] as Partial<TranslatorConfig> | undefined;
  return { ...getDefaultConfig(), ...saved };
}

export async function saveConfig(config: Partial<TranslatorConfig>): Promise<void> {
  const current = await getConfig();
  const merged = { ...current, ...config };
  await chrome.storage.local.set({ [STORAGE_KEY]: merged });
}
