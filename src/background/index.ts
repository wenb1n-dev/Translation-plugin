import { getConfig } from '../config';
import { translateText } from '../translator';
import type { RequestMessage } from '../types';

chrome.runtime.onInstalled.addListener(() => {
  chrome.contextMenus.create({
    id: 'translate-selection',
    title: '翻译选中文本',
    contexts: ['selection'],
  });
});

// Fallback: directly inject loading popup when content script is not loaded.
// This function is serialized and injected into the page, so it must be self-contained.
function injectLoadingPopup() {
  const existing = document.getElementById('llm-translator-popup');
  if (existing) existing.remove();

  let x = window.innerWidth / 2;
  let y = 100;
  const selection = window.getSelection();
  if (selection && selection.rangeCount > 0) {
    const rect = selection.getRangeAt(0).getBoundingClientRect();
    x = rect.left;
    y = rect.bottom + 10;
  }

  if (!document.getElementById('llm-translator-keyframes')) {
    const s = document.createElement('style');
    s.id = 'llm-translator-keyframes';
    s.textContent = '@keyframes llm-spin{to{transform:rotate(360deg)}}@keyframes llm-fade-in{from{opacity:0;transform:translateY(6px) scale(0.97)}to{opacity:1;transform:translateY(0) scale(1)}}';
    document.head.appendChild(s);
  }

  const popup = document.createElement('div');
  popup.id = 'llm-translator-popup';
  popup.style.cssText = 'position:fixed;background:#FFFFFF;border:1px solid #E5E5E5;border-radius:16px;font-family:-apple-system,BlinkMacSystemFont,system-ui,sans-serif;z-index:999999;box-shadow:0 2px 8px rgba(0,0,0,0.06),0 12px 32px rgba(0,0,0,0.08);animation:llm-fade-in 0.2s ease-out;overflow:hidden;';

  const inner = document.createElement('div');
  inner.style.cssText = 'padding:18px 48px 18px 20px;display:flex;align-items:center;gap:10px;min-width:180px;position:relative;';

  const spinner = document.createElement('span');
  spinner.style.cssText = 'width:16px;height:16px;border:2px solid #A1620733;border-top-color:#A16207;border-radius:50%;animation:llm-spin 0.6s linear infinite;flex-shrink:0;display:inline-block;';
  inner.appendChild(spinner);

  const label = document.createElement('span');
  label.textContent = 'Translating...';
  label.style.cssText = 'color:#525252;font-size:14px;font-weight:500;';
  inner.appendChild(label);

  popup.appendChild(inner);
  document.body.appendChild(popup);
  popup.style.left = x + 'px';
  popup.style.top = y + 'px';
  const r = popup.getBoundingClientRect();
  if (r.right > window.innerWidth) popup.style.left = (window.innerWidth - r.width - 12) + 'px';
  if (r.bottom > window.innerHeight) popup.style.top = (y - r.height - 16) + 'px';
}

// Fallback: directly inject result popup when content script is not loaded.
function injectResultPopup(translated: string, original: string, isError: boolean, sourceLang: string, targetLang: string) {
  const existing = document.getElementById('llm-translator-popup');
  if (existing) existing.remove();

  let x = window.innerWidth / 2;
  let y = 100;
  const selection = window.getSelection();
  if (selection && selection.rangeCount > 0) {
    const rect = selection.getRangeAt(0).getBoundingClientRect();
    x = rect.left;
    y = rect.bottom + 10;
  }

  if (!document.getElementById('llm-translator-keyframes')) {
    const s = document.createElement('style');
    s.id = 'llm-translator-keyframes';
    s.textContent = '@keyframes llm-spin{to{transform:rotate(360deg)}}@keyframes llm-fade-in{from{opacity:0;transform:translateY(6px) scale(0.97)}to{opacity:1;transform:translateY(0) scale(1)}}';
    document.head.appendChild(s);
  }

  const popup = document.createElement('div');
  popup.id = 'llm-translator-popup';
  popup.style.cssText = 'position:fixed;min-width:220px;max-width:400px;background:#FFFFFF;border:1px solid #E5E5E5;border-radius:16px;font-family:-apple-system,BlinkMacSystemFont,system-ui,sans-serif;z-index:999999;box-shadow:0 2px 8px rgba(0,0,0,0.06),0 12px 32px rgba(0,0,0,0.08);animation:llm-fade-in 0.2s ease-out;overflow:hidden;';

  const inner = document.createElement('div');
  inner.style.cssText = 'padding:16px 40px 16px 20px;position:relative;';

  // Label
  const labelEl = document.createElement('div');
  labelEl.textContent = isError ? 'ERROR' : 'TRANSLATION';
  labelEl.style.cssText = 'font-size:10px;font-weight:700;letter-spacing:0.08em;color:' + (isError ? '#DC2626' : '#A16207') + ';margin-bottom:14px;text-transform:uppercase;';
  inner.appendChild(labelEl);

  // Original text with speaker
  if (original && !isError) {
    const origRow = document.createElement('div');
    origRow.style.cssText = 'display:flex;align-items:flex-start;gap:4px;';

    const origSpeaker = document.createElement('span');
    origSpeaker.innerHTML = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 5L6 9H2v6h4l5 4V5z"/><path d="M15.54 8.46a5 5 0 010 7.07"/><path d="M19.07 4.93a10 10 0 010 14.14"/></svg>';
    origSpeaker.style.cssText = 'color:#A3A3A3;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;width:28px;height:28px;border-radius:6px;transition:all 0.15s ease;flex-shrink:0;margin-top:-3px;';
    const origIconHtml = origSpeaker.innerHTML;
    const origActiveIconHtml = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 5L6 9H2v6h4l5 4V5z"/><path d="M15.54 8.46a5 5 0 010 7.07"/><path d="M19.07 4.93a10 10 0 010 14.14"/><line x1="2" y1="2" x2="22" y2="22" stroke-width="2.5"/></svg>';
    origSpeaker.addEventListener('mouseenter', () => { if (!origSpeaker.dataset.active) { origSpeaker.style.color = '#525252'; origSpeaker.style.background = '#F5F5F5'; } });
    origSpeaker.addEventListener('mouseleave', () => { if (!origSpeaker.dataset.active) { origSpeaker.style.color = '#A3A3A3'; origSpeaker.style.background = 'transparent'; } });
    origSpeaker.addEventListener('click', (e) => {
      e.stopPropagation();
      if (window.speechSynthesis.speaking) {
        window.speechSynthesis.cancel();
        delete origSpeaker.dataset.active;
        origSpeaker.style.color = '#A3A3A3';
        origSpeaker.style.background = 'transparent';
        origSpeaker.innerHTML = origIconHtml;
      } else {
        const u = new SpeechSynthesisUtterance(original);
        u.lang = sourceLang;
        u.onend = () => { delete origSpeaker.dataset.active; origSpeaker.style.color = '#A3A3A3'; origSpeaker.style.background = 'transparent'; origSpeaker.innerHTML = origIconHtml; };
        origSpeaker.dataset.active = '1';
        origSpeaker.style.color = '#A16207';
        origSpeaker.style.background = '#FEF3C7';
        origSpeaker.innerHTML = origActiveIconHtml;
        window.speechSynthesis.speak(u);
      }
    });
    origRow.appendChild(origSpeaker);

    const orig = document.createElement('div');
    orig.textContent = original;
    orig.style.cssText = 'font-size:13px;color:#A3A3A3;line-height:1.5;flex:1;padding-top:2px;';
    origRow.appendChild(orig);

    inner.appendChild(origRow);

    // Divider
    const divider = document.createElement('div');
    divider.style.cssText = 'height:1px;background:#F0F0F0;margin:12px 0;';
    inner.appendChild(divider);
  }

  // Translated text with speaker
  const resultRow = document.createElement('div');
  resultRow.style.cssText = 'display:flex;align-items:flex-start;gap:4px;';

  const resultSpeaker = document.createElement('span');
  resultSpeaker.innerHTML = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 5L6 9H2v6h4l5 4V5z"/><path d="M15.54 8.46a5 5 0 010 7.07"/><path d="M19.07 4.93a10 10 0 010 14.14"/></svg>';
  resultSpeaker.style.cssText = 'color:#A3A3A3;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;width:28px;height:28px;border-radius:6px;transition:all 0.15s ease;flex-shrink:0;margin-top:-1px;';
  const resultIconHtml = resultSpeaker.innerHTML;
  const resultActiveIconHtml = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 5L6 9H2v6h4l5 4V5z"/><path d="M15.54 8.46a5 5 0 010 7.07"/><path d="M19.07 4.93a10 10 0 010 14.14"/><line x1="2" y1="2" x2="22" y2="22" stroke-width="2.5"/></svg>';
  resultSpeaker.addEventListener('mouseenter', () => { if (!resultSpeaker.dataset.active) { resultSpeaker.style.color = '#525252'; resultSpeaker.style.background = '#F5F5F5'; } });
  resultSpeaker.addEventListener('mouseleave', () => { if (!resultSpeaker.dataset.active) { resultSpeaker.style.color = '#A3A3A3'; resultSpeaker.style.background = 'transparent'; } });
  resultSpeaker.addEventListener('click', (e) => {
    e.stopPropagation();
    if (window.speechSynthesis.speaking) {
      window.speechSynthesis.cancel();
      delete resultSpeaker.dataset.active;
      resultSpeaker.style.color = '#A3A3A3';
      resultSpeaker.style.background = 'transparent';
      resultSpeaker.innerHTML = resultIconHtml;
    } else {
      const u = new SpeechSynthesisUtterance(translated);
      u.lang = targetLang;
      u.onend = () => { delete resultSpeaker.dataset.active; resultSpeaker.style.color = '#A3A3A3'; resultSpeaker.style.background = 'transparent'; resultSpeaker.innerHTML = resultIconHtml; };
      resultSpeaker.dataset.active = '1';
      resultSpeaker.style.color = '#A16207';
      resultSpeaker.style.background = '#FEF3C7';
      resultSpeaker.innerHTML = resultActiveIconHtml;
      window.speechSynthesis.speak(u);
    }
  });
  resultRow.appendChild(resultSpeaker);

  const result = document.createElement('div');
  result.textContent = translated;
  result.style.cssText = 'font-size:15px;color:#171717;font-weight:500;line-height:1.6;word-wrap:break-word;flex:1;';
  resultRow.appendChild(result);

  inner.appendChild(resultRow);

  // Close button
  const closeBtn = document.createElement('span');
  closeBtn.innerHTML = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M18 6L6 18"/><path d="M6 6l12 12"/></svg>';
  closeBtn.style.cssText = 'color:#A3A3A3;cursor:pointer;position:absolute;top:14px;right:14px;display:flex;align-items:center;justify-content:center;width:24px;height:24px;border-radius:6px;transition:all 0.15s ease;';
  closeBtn.addEventListener('mouseenter', () => { closeBtn.style.color = '#525252'; closeBtn.style.background = '#F5F5F5'; });
  closeBtn.addEventListener('mouseleave', () => { closeBtn.style.color = '#A3A3A3'; closeBtn.style.background = 'transparent'; });
  closeBtn.addEventListener('click', () => popup.remove());
  inner.appendChild(closeBtn);

  popup.appendChild(inner);
  document.body.appendChild(popup);
  popup.style.left = x + 'px';
  popup.style.top = y + 'px';
  const r = popup.getBoundingClientRect();
  if (r.right > window.innerWidth) popup.style.left = (window.innerWidth - r.width - 12) + 'px';
  if (r.bottom > window.innerHeight) popup.style.top = (y - r.height - 16) + 'px';

  setTimeout(() => {
    document.addEventListener('click', function handler(e: MouseEvent) {
      if (!popup.contains(e.target as Node)) {
        popup.remove();
        document.removeEventListener('click', handler);
      }
    });
  }, 100);
}

async function sendToTab(tabId: number, message: { type: string; [key: string]: unknown }) {
  try {
    await chrome.tabs.sendMessage(tabId, message);
  } catch {
    // Content script not loaded, use executeScript as fallback
    if (message.type === 'TRANSLATING') {
      await chrome.scripting.executeScript({
        target: { tabId },
        func: injectLoadingPopup,
      });
    } else if (message.type === 'TRANSLATE_RESULT') {
      await chrome.scripting.executeScript({
        target: { tabId },
        func: injectResultPopup,
        args: [message.translated as string, message.original as string, false, message.sourceLang as string, message.targetLang as string],
      });
    } else if (message.type === 'ERROR') {
      await chrome.scripting.executeScript({
        target: { tabId },
        func: injectResultPopup,
        args: [message.message as string, '', true, '', ''],
      });
    } else if (message.type === 'TRANSLATE_PAGE') {
      console.error('[LLM Translator] Content script not loaded. Please refresh the page.');
    }
  }
}

chrome.contextMenus.onClicked.addListener(async (info, tab) => {
  if (info.menuItemId === 'translate-selection' && info.selectionText && tab?.id) {
    // Show loading state immediately
    await sendToTab(tab.id, { type: 'TRANSLATING' });

    const config = await getConfig();
    try {
      const translated = await translateText(info.selectionText, config);
      await sendToTab(tab.id, {
        type: 'TRANSLATE_RESULT',
        original: info.selectionText,
        translated,
        sourceLang: config.sourceLang,
        targetLang: config.targetLang,
      });
    } catch (err) {
      await sendToTab(tab.id, {
        type: 'ERROR',
        message: err instanceof Error ? err.message : 'Translation failed',
      });
    }
  }
});

chrome.runtime.onMessage.addListener(
  (message: RequestMessage, _sender, sendResponse) => {
    if (message.type === 'TRANSLATE_PAGE') {
      getConfig().then(async (config) => {
        const tabs = await chrome.tabs.query({ active: true, currentWindow: true });
        const tabId = tabs[0]?.id;
        if (tabId) {
          await sendToTab(tabId, {
            type: 'TRANSLATE_PAGE',
            config,
          });
        }
        sendResponse({ ok: true });
      });
      return true;
    }
  },
);
