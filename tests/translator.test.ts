import { describe, it, expect, vi, beforeEach } from 'vitest';
import { translateText, translateBatch } from '../src/translator';

// Mock global fetch
const mockFetch = vi.fn();
globalThis.fetch = mockFetch;

describe('Translator - translateText', () => {
  beforeEach(() => {
    mockFetch.mockReset();
  });

  it('should call LLM API with correct format and return translated text', async () => {
    mockFetch.mockResolvedValueOnce({
      ok: true,
      json: async () => ({
        choices: [
          { message: { content: '你好世界' } },
        ],
      }),
    });

    const result = await translateText('Hello world', {
      apiKey: 'sk-test',
      apiUrl: 'https://api.openai.com/v1/chat/completions',
      model: 'gpt-4o-mini',
      sourceLang: 'en',
      targetLang: 'zh',
    });

    expect(mockFetch).toHaveBeenCalledWith(
      'https://api.openai.com/v1/chat/completions',
      expect.objectContaining({
        method: 'POST',
        headers: expect.objectContaining({
          'Authorization': 'Bearer sk-test',
          'Content-Type': 'application/json',
        }),
      }),
    );

    const body = JSON.parse(mockFetch.mock.calls[0][1].body);
    expect(body.model).toBe('gpt-4o-mini');
    expect(body.messages).toHaveLength(2);
    expect(body.messages[0].role).toBe('system');
    expect(body.messages[1].role).toBe('user');
    expect(body.messages[1].content).toContain('Hello world');

    expect(result).toBe('你好世界');
  });

  it('should throw error when API returns non-ok response', async () => {
    mockFetch.mockResolvedValueOnce({
      ok: false,
      status: 401,
      statusText: 'Unauthorized',
      json: async () => ({ error: 'invalid key' }),
    });

    await expect(
      translateText('Hello', {
        apiKey: 'bad-key',
        apiUrl: 'https://api.openai.com/v1/chat/completions',
        model: 'gpt-4o-mini',
        sourceLang: 'en',
        targetLang: 'zh',
      }),
    ).rejects.toThrow('LLM API error: 401');
  });

  it('should batch translate multiple texts', async () => {
    mockFetch.mockResolvedValueOnce({
      ok: true,
      json: async () => ({
        choices: [
          { message: { content: '你好\n---\n世界\n---\n再见' } },
        ],
      }),
    });

    const results = await translateBatch(['Hello', 'World', 'Goodbye'], {
      apiKey: 'sk-test',
      apiUrl: 'https://api.openai.com/v1/chat/completions',
      model: 'gpt-4o-mini',
      sourceLang: 'en',
      targetLang: 'zh',
    });

    expect(results).toEqual(['你好', '世界', '再见']);

    const body = JSON.parse(mockFetch.mock.calls[0][1].body);
    expect(body.messages[1].content).toContain('Hello');
    expect(body.messages[1].content).toContain('World');
    expect(body.messages[1].content).toContain('Goodbye');
  });
});
