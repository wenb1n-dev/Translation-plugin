import { getConfig, saveConfig } from '../config';

const $ = <T extends HTMLElement>(id: string) =>
  document.getElementById(id) as T;

async function loadConfig() {
  const config = await getConfig();
  $<HTMLInputElement>('apiKey').value = config.apiKey;
  $<HTMLInputElement>('apiUrl').value = config.apiUrl;
  $<HTMLInputElement>('model').value = config.model;
  $<HTMLSelectElement>('sourceLang').value = config.sourceLang;
  $<HTMLSelectElement>('targetLang').value = config.targetLang;
}

async function onSave() {
  const saveBtn = $<HTMLButtonElement>('save');
  const status = $('status');

  saveBtn.disabled = true;
  saveBtn.textContent = 'Saving...';

  await saveConfig({
    apiKey: $<HTMLInputElement>('apiKey').value,
    apiUrl: $<HTMLInputElement>('apiUrl').value,
    model: $<HTMLInputElement>('model').value,
    sourceLang: $<HTMLSelectElement>('sourceLang').value,
    targetLang: $<HTMLSelectElement>('targetLang').value,
  });

  saveBtn.disabled = false;
  saveBtn.textContent = 'Save Settings';
  status.textContent = 'Settings saved';
  status.className = 'status success';
  setTimeout(() => {
    status.textContent = '';
    status.className = 'status';
  }, 2000);
}

function onTranslatePage() {
  const btn = $<HTMLButtonElement>('translatePage');
  const btnText = $('translatePageText');

  btn.disabled = true;
  btnText.textContent = 'Translating...';

  // Inject spinner
  const existingSpinner = btn.querySelector('.spinner');
  if (!existingSpinner) {
    const spinner = document.createElement('span');
    spinner.className = 'spinner';
    btn.appendChild(spinner);
  }

  chrome.runtime.sendMessage({ type: 'TRANSLATE_PAGE' }, () => {
    // Close popup after a brief delay so user sees the loading state
    setTimeout(() => window.close(), 400);
  });
}

document.addEventListener('DOMContentLoaded', loadConfig);
$('save').addEventListener('click', onSave);
$('translatePage').addEventListener('click', onTranslatePage);
