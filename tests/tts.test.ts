import { describe, it, expect, vi, beforeEach } from 'vitest';
import { speak, stop, isSpeaking, mapLang } from '../src/tts';

// Mock speechSynthesis
const mockSpeak = vi.fn();
const mockCancel = vi.fn();
globalThis.speechSynthesis = {
  speak: mockSpeak,
  cancel: mockCancel,
  getVoices: vi.fn(() => []),
} as unknown as SpeechSynthesis;

// Mock SpeechSynthesisUtterance
globalThis.SpeechSynthesisUtterance = vi.fn().mockImplementation((text: string) => ({
  text,
  lang: '',
  rate: 1,
})) as unknown as typeof SpeechSynthesisUtterance;

describe('TTS - speak', () => {
  beforeEach(() => {
    mockSpeak.mockReset();
    mockCancel.mockReset();
  });

  it('should call speechSynthesis.speak with an utterance containing the text', () => {
    speak('你好世界');

    expect(mockSpeak).toHaveBeenCalledTimes(1);
    const utterance = mockSpeak.mock.calls[0][0];
    expect(utterance.text).toBe('你好世界');
  });
});

describe('TTS - stop', () => {
  beforeEach(() => {
    mockSpeak.mockReset();
    mockCancel.mockReset();
  });

  it('should call speechSynthesis.cancel to stop speaking', () => {
    stop();

    expect(mockCancel).toHaveBeenCalledTimes(1);
  });
});

describe('TTS - isSpeaking', () => {
  beforeEach(() => {
    mockSpeak.mockReset();
    mockCancel.mockReset();
  });

  it('should return true after speak, false after stop', () => {
    expect(isSpeaking()).toBe(false);

    speak('hello');
    expect(isSpeaking()).toBe(true);

    stop();
    expect(isSpeaking()).toBe(false);
  });
});

describe('TTS - lang option', () => {
  beforeEach(() => {
    mockSpeak.mockReset();
    mockCancel.mockReset();
  });

  it('should set utterance.lang when lang option is provided', () => {
    speak('你好', { lang: 'zh-CN' });

    const utterance = mockSpeak.mock.calls[0][0];
    expect(utterance.lang).toBe('zh-CN');
  });

  it('should set utterance.rate when rate option is provided', () => {
    speak('hello', { rate: 0.8 });

    const utterance = mockSpeak.mock.calls[0][0];
    expect(utterance.rate).toBe(0.8);
  });

  it('should call onEnd callback when utterance ends', () => {
    const onEnd = vi.fn();
    speak('hello', { onEnd });

    const utterance = mockSpeak.mock.calls[0][0];
    utterance.onend();

    expect(onEnd).toHaveBeenCalledTimes(1);
  });

  it('should call onEnd callback when utterance errors', () => {
    const onEnd = vi.fn();
    speak('hello', { onEnd });

    const utterance = mockSpeak.mock.calls[0][0];
    utterance.onerror();

    expect(onEnd).toHaveBeenCalledTimes(1);
  });
});

describe('TTS - mapLang', () => {
  it('should map common language codes to BCP-47 tags', () => {
    expect(mapLang('en')).toBe('en-US');
    expect(mapLang('zh')).toBe('zh-CN');
    expect(mapLang('ja')).toBe('ja-JP');
    expect(mapLang('ko')).toBe('ko-KR');
    expect(mapLang('fr')).toBe('fr-FR');
    expect(mapLang('de')).toBe('de-DE');
    expect(mapLang('es')).toBe('es-ES');
    expect(mapLang('ru')).toBe('ru-RU');
  });

  it('should pass through already valid BCP-47 tags', () => {
    expect(mapLang('zh-CN')).toBe('zh-CN');
    expect(mapLang('en-US')).toBe('en-US');
  });

  it('should pass through unknown codes as-is', () => {
    expect(mapLang('xx')).toBe('xx');
  });
});
