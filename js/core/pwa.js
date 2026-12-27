export function pwa(onInstall) {
  if ('serviceWorker' in navigator && location.protocol.startsWith('http')) addEventListener('load', () => navigator.serviceWorker.register('./sw.js').catch((e) => console.warn('離線功能未啟用', e)));
  addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); onInstall?.(() => e.prompt()); });
}
