/* Sarmad Zon — unified PWA installation helper
   Android/Chromium: native beforeinstallprompt flow.
   iOS/iPadOS: Safari Add to Home Screen instructions.
   The helper also registers the correct worker once and persists dismissals. */
(() => {
  'use strict';

  const path = location.pathname;
  const isScanner = path.includes('/s.scaner/');
  const app = path.includes('/cv/') ? { key: 'cv', name: 'منشئ السيرة الذاتية' }
    : isScanner ? { key: 'scanner', name: 'سكنر' }
    : path.includes('/games/') ? { key: 'games', name: 'ساحة الألعاب' }
    : path.includes('/library/') ? { key: 'library', name: 'مكتبتي الرقمية' }
    : null;

  const isIOS = /iPhone|iPad|iPod/i.test(navigator.userAgent) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const isStandalone = () =>
    Boolean(window.matchMedia?.('(display-mode: standalone)').matches) ||
    navigator.standalone === true;
  const storageKey = app ? `sarmad-pwa-install:${app.key}` : '';
  const read = key => { try { return localStorage.getItem(`${storageKey}:${key}`); } catch (_) { return null; } };
  const write = (key, value) => { try { localStorage.setItem(`${storageKey}:${key}`, value); } catch (_) {} };
  const snoozed = () => {
    const until = Number(read('snooze-until') || 0);
    return until > Date.now();
  };
  const snooze = () => write('snooze-until', String(Date.now() + 7 * 864e5));

  let deferredPrompt = null;
  let banner = null;
  let registered = false;

  function registerWorkerOnce() {
    if (registered || !app || !('serviceWorker' in navigator) || !/^https?:$/.test(location.protocol)) return;
    registered = true;
    const swUrl = isScanner ? './sw.js' : '../sw.js';
    const scope = isScanner ? './' : '../';
    navigator.serviceWorker.register(swUrl, { scope })
      .then(registration => navigator.serviceWorker.ready.then(() => registration))
      .catch(error => console.warn('Service Worker registration failed:', error));
  }

  function removeBanner() {
    if (!banner) return;
    const current = banner;
    banner = null;
    current.classList.remove('pwa-install-visible');
    setTimeout(() => current.remove(), 220);
  }

  function showIOSGuide() {
    if (!app || isStandalone() || !isIOS || snoozed() || banner) return;
    buildBanner('ios');
  }

  function buildBanner(kind) {
    if (!app || banner || isStandalone() || snoozed()) return;
    const native = kind === 'native';
    const style = document.createElement('style');
    style.id = 'sarmad-pwa-install-style';
    style.textContent = `
      #sarmad-pwa-install { position:fixed; inset:auto 12px 14px; z-index:2147483000; display:flex; justify-content:center; direction:rtl; font-family:inherit; }
      #sarmad-pwa-install .card { width:min(520px,100%); padding:16px; border:1px solid rgba(23,98,63,.22); border-radius:20px; background:#fff; color:#193b2a; box-shadow:0 10px 36px rgba(0,0,0,.22); }
      #sarmad-pwa-install h2 { margin:0 34px 4px 0; font-size:16px; }
      #sarmad-pwa-install p { margin:0 0 9px; color:#52655a; font-size:13px; line-height:1.65; }
      #sarmad-pwa-install ol { margin:8px 0 12px; padding-right:23px; color:#33483a; font-size:13px; line-height:2; }
      #sarmad-pwa-prompt-actions { display:flex; gap:8px; align-items:center; }
      #sarmad-pwa-prompt-actions button { min-height:40px; border:0; border-radius:11px; padding:0 14px; font:700 13px inherit; cursor:pointer; }
      #sarmad-pwa-install .primary { color:#fff; background:#17623f; }
      #sarmad-pwa-install .secondary { color:#52655a; background:#edf3ef; }
      #sarmad-pwa-install .close { position:absolute; left:20px; top:17px; border:0; background:transparent; color:#52655a; font-size:20px; cursor:pointer; }
      @media (prefers-color-scheme:dark) { #sarmad-pwa-install .card { background:#24352b; color:#f1f7f1; } #sarmad-pwa-install p,#sarmad-pwa-install ol { color:#c0d0c4; } #sarmad-pwa-install .secondary { background:#385143; color:#e5f0e7; } }
    `;
    document.head.appendChild(style);
    banner = document.createElement('aside');
    banner.id = 'sarmad-pwa-install';
    banner.setAttribute('role', 'dialog');
    banner.setAttribute('aria-label', 'تثبيت التطبيق');
    banner.innerHTML = native
      ? `<div class="card"><button class="close" type="button" aria-label="إغلاق">×</button><h2>ثبّت ${app.name}</h2><p>افتح التطبيق بسرعة من الشاشة الرئيسية، ويمكن استخدامه مثل تطبيق مستقل.</p><div id="sarmad-pwa-prompt-actions"><button class="primary" type="button">تثبيت التطبيق</button><button class="secondary" type="button">لاحقًا</button></div></div>`
      : `<div class="card"><button class="close" type="button" aria-label="إغلاق">×</button><h2>أضف ${app.name} إلى الشاشة الرئيسية</h2><p>على iPhone وiPad لا يظهر زر تثبيت تلقائي؛ استخدم خطوات Safari التالية.</p><ol><li>افتح الصفحة في Safari.</li><li>اضغط زر المشاركة.</li><li>اختر «إضافة إلى الشاشة الرئيسية» ثم «إضافة».</li></ol><div id="sarmad-pwa-prompt-actions"><button class="primary" type="button">فهمت</button><button class="secondary" type="button">لاحقًا</button></div></div>`;
    document.body.appendChild(banner);
    requestAnimationFrame(() => banner?.classList.add('pwa-install-visible'));
    const close = () => { snooze(); removeBanner(); };
    banner.querySelector('.close').addEventListener('click', close);
    banner.querySelector('.secondary').addEventListener('click', close);
    banner.querySelector('.primary').addEventListener('click', async () => {
      if (!native) { snooze(); removeBanner(); return; }
      const promptEvent = deferredPrompt;
      deferredPrompt = null;
      removeBanner();
      if (!promptEvent) return;
      try { await promptEvent.prompt(); await promptEvent.userChoice; } catch (_) {}
    });
  }

  function maybeShow() {
    registerWorkerOnce();
    if (!app || isStandalone() || snoozed() || banner) return;
    if (deferredPrompt) buildBanner('native');
    else if (isIOS) showIOSGuide();
  }

  window.addEventListener('beforeinstallprompt', event => {
    event.preventDefault();
    deferredPrompt = event;
    maybeShow();
  });
  window.addEventListener('appinstalled', () => {
    deferredPrompt = null;
    write('installed', '1');
    removeBanner();
  });
  window.addEventListener('DOMContentLoaded', () => setTimeout(maybeShow, 300));
  registerWorkerOnce();
})();
