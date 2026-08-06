// Shared popup styles for content script and background fallback injection.
// Light, spacious, Apple-style card design with gold accent.

export const POPUP_KEYFRAMES = `
@keyframes llm-spin { to { transform: rotate(360deg); } }
@keyframes llm-fade-in {
  from { opacity: 0; transform: translateY(6px) scale(0.97); }
  to { opacity: 1; transform: translateY(0) scale(1); }
}
@keyframes llm-fade-out {
  from { opacity: 1; transform: scale(1); }
  to { opacity: 0; transform: scale(0.97); }
}
`;

export const POPUP_BASE_CSS = [
  'position: fixed',
  'background: #FFFFFF',
  'border: 1px solid #E5E5E5',
  'border-radius: 16px',
  'font-family: -apple-system, BlinkMacSystemFont, "Inter", system-ui, sans-serif',
  'z-index: 999999',
  'box-shadow: 0 2px 8px rgba(0,0,0,0.06), 0 12px 32px rgba(0,0,0,0.08)',
  'animation: llm-fade-in 0.2s ease-out',
  'overflow: hidden',
].join(';');

export function injectKeyframes() {
  if (!document.getElementById('llm-translator-keyframes')) {
    const style = document.createElement('style');
    style.id = 'llm-translator-keyframes';
    style.textContent = POPUP_KEYFRAMES;
    document.head.appendChild(style);
  }
}

export function createSpinner(color = '#A16207'): HTMLElement {
  const spinner = document.createElement('span');
  spinner.style.cssText = [
    'width: 16px',
    'height: 16px',
    `border: 2px solid ${color}33`,
    `border-top-color: ${color}`,
    'border-radius: 50%',
    'animation: llm-spin 0.6s linear infinite',
    'flex-shrink: 0',
    'display: inline-block',
  ].join(';');
  return spinner;
}

export function createCloseButton(onClose: () => void): HTMLElement {
  const btn = document.createElement('span');
  btn.innerHTML = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M18 6L6 18"/><path d="M6 6l12 12"/></svg>';
  btn.style.cssText = [
    'color: #A3A3A3',
    'cursor: pointer',
    'position: absolute',
    'top: 14px',
    'right: 14px',
    'display: flex',
    'align-items: center',
    'justify-content: center',
    'width: 24px',
    'height: 24px',
    'border-radius: 6px',
    'transition: all 0.15s ease',
  ].join(';');
  btn.addEventListener('mouseenter', () => {
    btn.style.color = '#525252';
    btn.style.background = '#F5F5F5';
  });
  btn.addEventListener('mouseleave', () => {
    btn.style.color = '#A3A3A3';
    btn.style.background = 'transparent';
  });
  btn.addEventListener('click', onClose);
  return btn;
}

const SPEAKER_ICON = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 5L6 9H2v6h4l5 4V5z"/><path d="M15.54 8.46a5 5 0 010 7.07"/><path d="M19.07 4.93a10 10 0 010 14.14"/></svg>';
const SPEAKER_ACTIVE_ICON = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 5L6 9H2v6h4l5 4V5z"/><path d="M15.54 8.46a5 5 0 010 7.07"/><path d="M19.07 4.93a10 10 0 010 14.14"/><line x1="2" y1="2" x2="22" y2="22" stroke-width="2.5"/></svg>';

export function createSpeakerButton(onToggle: () => boolean): HTMLElement {
  const btn = document.createElement('span');
  btn.innerHTML = SPEAKER_ICON;
  btn.style.cssText = [
    'color: #A3A3A3',
    'cursor: pointer',
    'display: inline-flex',
    'align-items: center',
    'justify-content: center',
    'width: 28px',
    'height: 28px',
    'border-radius: 6px',
    'transition: all 0.15s ease',
    'flex-shrink: 0',
  ].join(';');
  btn.addEventListener('mouseenter', () => {
    if (!btn.dataset.active) {
      btn.style.color = '#525252';
      btn.style.background = '#F5F5F5';
    }
  });
  btn.addEventListener('mouseleave', () => {
    if (!btn.dataset.active) {
      btn.style.color = '#A3A3A3';
      btn.style.background = 'transparent';
    }
  });
  btn.addEventListener('click', (e) => {
    e.stopPropagation();
    const isActive = onToggle();
    if (isActive) {
      btn.dataset.active = '1';
      btn.innerHTML = SPEAKER_ACTIVE_ICON;
      btn.style.color = '#A16207';
      btn.style.background = '#FEF3C7';
    } else {
      delete btn.dataset.active;
      btn.innerHTML = SPEAKER_ICON;
      btn.style.color = '#A3A3A3';
      btn.style.background = 'transparent';
    }
  });
  return btn;
}

export function resetSpeakerButton(btn: HTMLElement): void {
  delete btn.dataset.active;
  btn.innerHTML = SPEAKER_ICON;
  btn.style.color = '#A3A3A3';
  btn.style.background = 'transparent';
}

export function adjustPopupPosition(popup: HTMLElement, x: number, y: number) {
  popup.style.left = `${x}px`;
  popup.style.top = `${y}px`;
  const rect = popup.getBoundingClientRect();
  if (rect.right > window.innerWidth) {
    popup.style.left = `${window.innerWidth - rect.width - 12}px`;
  }
  if (rect.bottom > window.innerHeight) {
    popup.style.top = `${y - rect.height - 16}px`;
  }
  if (rect.left < 0) {
    popup.style.left = '12px';
  }
}
