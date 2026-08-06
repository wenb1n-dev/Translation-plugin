import { getConfig } from '../config';
import { translateBatch } from '../translator';
import { getTextNodes, replaceTextInNode } from './dom-utils';
import { injectKeyframes, createSpinner, createCloseButton, createSpeakerButton, resetSpeakerButton, adjustPopupPosition, POPUP_BASE_CSS } from './popup-styles';
import { speak, stop, isSpeaking, mapLang } from '../tts';

// --- Page translation ---

let isTranslating = false;

async function translatePage() {
  if (isTranslating) return;
  isTranslating = true;

  showLoadingBanner();

  try {
    const config = await getConfig();
    const textNodes = getTextNodes(document.body);
    const texts = textNodes.map((n) => n.nodeValue!.trim());

    const CHUNK_SIZE = 20;
    for (let i = 0; i < texts.length; i += CHUNK_SIZE) {
      updateLoadingBanner(i, texts.length);
      const chunk = texts.slice(i, i + CHUNK_SIZE);
      const translations = await translateBatch(chunk, config);
      for (let j = 0; j < translations.length; j++) {
        replaceTextInNode(textNodes[i + j], translations[j]);
      }
    }

    removeLoadingBanner();
  } catch (err) {
    removeLoadingBanner();
    showPopup(
      String(err instanceof Error ? err.message : 'Translation failed'),
      '', true,
    );
  } finally {
    isTranslating = false;
  }
}

// --- Loading banner for page translation ---

let loadingBanner: HTMLDivElement | null = null;

function showLoadingBanner() {
  removeLoadingBanner();
  injectKeyframes();

  loadingBanner = document.createElement('div');
  loadingBanner.id = 'llm-translator-loading';
  loadingBanner.style.cssText = [
    'position: fixed',
    'top: 20px',
    'left: 50%',
    'transform: translateX(-50%)',
    'padding: 12px 24px 12px 20px',
    'background: #FFFFFF',
    'border: 1px solid #E5E5E5',
    'border-left: 3px solid #A16207',
    'border-radius: 12px',
    'font-size: 13px',
    'font-family: -apple-system, BlinkMacSystemFont, "Inter", system-ui, sans-serif',
    'color: #404040',
    'z-index: 999999',
    'box-shadow: 0 2px 8px rgba(0,0,0,0.06), 0 8px 24px rgba(0,0,0,0.06)',
    'display: flex',
    'align-items: center',
    'gap: 12px',
    'animation: llm-fade-in 0.2s ease-out',
  ].join(';');

  loadingBanner.appendChild(createSpinner('#A16207'));

  const text = document.createElement('span');
  text.textContent = 'Translating page...';
  text.id = 'llm-translator-loading-text';
  text.style.fontWeight = '500';
  loadingBanner.appendChild(text);

  document.body.appendChild(loadingBanner);
}

function updateLoadingBanner(done: number, total: number) {
  const text = document.getElementById('llm-translator-loading-text');
  if (text) {
    text.textContent = `Translating... ${Math.min(done + 20, total)}/${total}`;
  }
}

function removeLoadingBanner() {
  if (loadingBanner) {
    loadingBanner.remove();
    loadingBanner = null;
  }
}

// --- Selection translation popup ---

let popup: HTMLDivElement | null = null;

function getSelectionPosition(): { x: number; y: number } {
  const selection = window.getSelection();
  if (selection && selection.rangeCount > 0) {
    const rect = selection.getRangeAt(0).getBoundingClientRect();
    return { x: rect.left, y: rect.bottom + 10 };
  }
  return { x: window.innerWidth / 2, y: 100 };
}

function showPopup(translated: string, original: string, isError = false, isLoading = false, sourceLang = '', targetLang = '') {
  removePopup();
  // Stop any ongoing speech when popup is recreated
  stop();
  injectKeyframes();

  const { x, y } = getSelectionPosition();

  popup = document.createElement('div');
  popup.id = 'llm-translator-popup';
  popup.style.cssText = POPUP_BASE_CSS;
  popup.style.minWidth = '220px';
  popup.style.maxWidth = '400px';

  // Inner container - padding-right reserves space for the close button
  const inner = document.createElement('div');
  inner.style.cssText = 'padding: 16px 40px 16px 20px; position: relative;';
  if (isLoading) {
    inner.style.minWidth = '180px';
    inner.style.display = 'flex';
    inner.style.alignItems = 'center';
    inner.style.gap = '10px';
    inner.style.padding = '18px 48px 18px 20px';

    inner.appendChild(createSpinner('#A16207'));
    const label = document.createElement('span');
    label.textContent = 'Translating...';
    label.style.cssText = 'color: #525252; font-size: 14px; font-weight: 500;';
    inner.appendChild(label);
  } else {
    // Accent label
    const label = document.createElement('div');
    label.textContent = isError ? 'ERROR' : 'TRANSLATION';
    label.style.cssText = [
      'font-size: 10px',
      'font-weight: 700',
      'letter-spacing: 0.08em',
      `color: ${isError ? '#DC2626' : '#A16207'}`,
      'margin-bottom: 14px',
      'text-transform: uppercase',
    ].join(';');
    inner.appendChild(label);

    // Original text with speaker button
    if (original && !isError) {
      const origRow = document.createElement('div');
      origRow.style.cssText = 'display: flex; align-items: flex-start; gap: 4px;';

      const origSpeaker = createSpeakerButton(() => {
        if (isSpeaking()) { stop(); return false; }
        speak(original, { lang: mapLang(sourceLang), onEnd: () => resetSpeakerButton(origSpeaker) });
        return true;
      });
      origSpeaker.style.marginTop = '-3px';
      origRow.appendChild(origSpeaker);

      const orig = document.createElement('div');
      orig.textContent = original;
      orig.style.cssText = [
        'font-size: 13px',
        'color: #A3A3A3',
        'line-height: 1.5',
        'flex: 1',
        'padding-top: 2px',
      ].join(';');
      origRow.appendChild(orig);

      inner.appendChild(origRow);

      // Divider between original and translated
      const divider = document.createElement('div');
      divider.style.cssText = 'height: 1px; background: #F0F0F0; margin: 12px 0;';
      inner.appendChild(divider);
    }

    // Translated text with speaker button
    const resultRow = document.createElement('div');
    resultRow.style.cssText = 'display: flex; align-items: flex-start; gap: 4px;';

    const resultSpeaker = createSpeakerButton(() => {
      if (isSpeaking()) { stop(); return false; }
      speak(translated, { lang: mapLang(targetLang), onEnd: () => resetSpeakerButton(resultSpeaker) });
      return true;
    });
    resultSpeaker.style.marginTop = '-1px';
    resultRow.appendChild(resultSpeaker);

    const result = document.createElement('div');
    result.textContent = translated;
    result.style.cssText = [
      'font-size: 15px',
      'color: #171717',
      'font-weight: 500',
      'line-height: 1.6',
      'word-wrap: break-word',
      'flex: 1',
    ].join(';');
    resultRow.appendChild(result);

    inner.appendChild(resultRow);
  }

  popup.appendChild(inner);

  // Close button
  const closeBtn = createCloseButton(removePopup);
  inner.appendChild(closeBtn);

  document.body.appendChild(popup);
  adjustPopupPosition(popup, x, y);
}

function removePopup() {
  if (popup) {
    popup.remove();
    popup = null;
  }
}

// --- Message listener ---

chrome.runtime.onMessage.addListener((message, _sender, _sendResponse) => {
  if (message.type === 'TRANSLATE_PAGE') {
    translatePage();
  } else if (message.type === 'TRANSLATING') {
    showPopup('', '', false, true);
  } else if (message.type === 'TRANSLATE_RESULT') {
    showPopup(message.translated, message.original, false, false, message.sourceLang, message.targetLang);
  } else if (message.type === 'ERROR') {
    showPopup(message.message, '', true);
  }
});

// Close popup on click outside
document.addEventListener('click', (e) => {
  if (popup && !popup.contains(e.target as Node)) {
    removePopup();
  }
});
