import { exportResults, importResults } from './progress.js?v=ekran1';

const byId = id => document.getElementById(id);
const apple = /iPhone|iPad|iPod/.test(navigator.userAgent) ||
  (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const installed = navigator.standalone || matchMedia('(display-mode: standalone)').matches;
const install = byId('install');
let offer;
if (!installed) {
  install.hidden = !(apple || /Android/.test(navigator.userAgent) || navigator.maxTouchPoints);
  byId(apple ? 'apple' : 'android').hidden = false;
  window.addEventListener('beforeinstallprompt', event => {
    event.preventDefault();
    offer = event;
    install.hidden = false;
  });
  window.addEventListener('appinstalled', () => {
    install.hidden = true;
    offer = null;
  });
  install.onclick = async () => {
    if (offer) {
      const prompt = offer;
      offer = null;
      try {
        await prompt.prompt();
        return;
      } catch {} // Some browsers withdraw the prompt when the tab changes.
    }
    byId('instructions').showModal();
  };
}

const code = byId('code');
const notice = byId('notice');
byId('results').hidden = false;
byId('results').onclick = () => {
  code.value = notice.value = '';
  byId('transfer').showModal();
};
byId('copy').onclick = async () => {
  let text;
  try {
    text = exportResults(localStorage);
  } catch {
    notice.value = 'Nie udało się odczytać wyników na tym urządzeniu.';
    return;
  }
  try {
    await navigator.clipboard.writeText(text);
    notice.value = 'Kod skopiowany. Wklej go w aplikacji lub drugiej przeglądarce.';
  } catch {
    code.value = text;
    code.focus();
    code.select();
    notice.value = 'Skopiuj zaznaczony kod ręcznie.';
  }
};
byId('merge').onclick = () => {
  try {
    importResults(localStorage, code.value);
    code.value = '';
    notice.value = 'Gotowe! Wyniki z obu zapisów są połączone.';
  } catch (error) {
    notice.value = error.name === 'QuotaExceededError' || error.name === 'SecurityError'
      ? 'Przeglądarka nie pozwala zapisać wyników.'
      : 'Sprawdź, czy kod jest cały. Zaczyna się od MI1-.';
  }
};
