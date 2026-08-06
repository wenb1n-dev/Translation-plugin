import { describe, it, expect, beforeEach } from 'vitest';
import { getConfig, saveConfig, getDefaultConfig } from '../src/config';

// Mock chrome.storage.local
const storage: Record<string, unknown> = {};
globalThis.chrome = {
  storage: {
    local: {
      get: async (key: string) => ({ [key]: storage[key] }),
      set: async (items: Record<string, unknown>) => {
        Object.assign(storage, items);
      },
    },
  },
} as unknown as typeof chrome;

describe('Config - default values', () => {
  beforeEach(() => {
    Object.keys(storage).forEach((k) => delete storage[k]);
  });

  it('should return default config when nothing is saved', async () => {
    const config = await getConfig();
    expect(config).toEqual(getDefaultConfig());
    expect(config.apiKey).toBe('');
    expect(config.apiUrl).toBe('https://api.openai.com/v1/chat/completions');
    expect(config.model).toBe('gpt-4o-mini');
    expect(config.sourceLang).toBe('en');
    expect(config.targetLang).toBe('zh');
  });

  it('should save and read back config', async () => {
    await saveConfig({ apiKey: 'sk-test', model: 'deepseek-chat' });
    const config = await getConfig();
    expect(config.apiKey).toBe('sk-test');
    expect(config.model).toBe('deepseek-chat');
    // unsaved fields keep default
    expect(config.apiUrl).toBe('https://api.openai.com/v1/chat/completions');
  });

  it('should merge partial config updates', async () => {
    await saveConfig({ apiKey: 'sk-1' });
    await saveConfig({ model: 'gpt-4o' });
    const config = await getConfig();
    expect(config.apiKey).toBe('sk-1');
    expect(config.model).toBe('gpt-4o');
  });
});
