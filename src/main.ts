import './styles.css';
import '@fontsource/barlow-condensed/latin-600.css';
import '@fontsource/barlow-condensed/latin-700.css';
import { initI18n } from './core/i18n';
import { startRouter } from './core/router';

initI18n();
startRouter(document.getElementById('app')!);

// Capture the install prompt so Settings/Home can offer "Install app".
declare global {
  interface Window {
    __installPrompt?: Event & { prompt: () => Promise<void> };
  }
}
window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault();
  window.__installPrompt = e as Window['__installPrompt'];
  document.documentElement.classList.add('can-install');
});

if ('serviceWorker' in navigator && import.meta.env.PROD) {
  import('virtual:pwa-register').then(({ registerSW }) => registerSW({ immediate: true })).catch(() => {});
}
