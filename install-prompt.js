(() => {
  'use strict';
  const path = location.pathname;
  const config = path.includes('/cv/') ? {key:'cv',label:'تثبيت التطبيق'}
    : path.includes('/s.scaner/') ? {key:'scanner',label:'تثبيت التطبيق'}
    : path.includes('/sin/') ? {key:'sin',label:'تثبيت التطبيق'}
    : path.includes('/masroofati/') ? {key:'masroofati',label:'تثبيت التطبيق'}
    : path.includes('/library/') ? {key:'library',label:'تثبيت المكتبة'}
    : null;
  if (!config || path.includes('/games/')) return;

  const installedKey = 'sarmad-zone-installed-' + config.key;
  const standalone = () =>
    (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) ||
    navigator.standalone === true;
  const hide = () => { if (button) button.remove(); };

  let installed = standalone();
  try { installed = installed || localStorage.getItem(installedKey) === '1'; } catch (_) {}
  if (installed) return;

  let installEvent = null;
  let button = null;

  const style = document.createElement('style');
  style.textContent = `
    #szInstallBtn {
      position: fixed;
      left: 12px;
      bottom: calc(env(safe-area-inset-bottom, 0px) + 14px);
      z-index: 10000;
      display: none;
      align-items: center;
      justify-content: center;
      min-height: 36px;
      padding: 7px 12px;
      border: 1px solid rgba(231,196,119,.9);
      border-radius: 999px;
      background: linear-gradient(135deg,#15583b,#0d3f29);
      color: #fff;
      font: 700 12px/1.2 Tahoma,Arial,sans-serif;
      cursor: pointer;
      white-space: nowrap;
      box-shadow: 0 4px 14px rgba(8,40,26,.22);
      -webkit-tap-highlight-color: transparent;
    }
    #szInstallBtn:active { transform: scale(.97); }
    #szInstallBtn:focus-visible { outline: 3px solid #d9b45f; outline-offset: 3px; }
    @media (max-width:360px) {
      #szInstallBtn { left:8px; bottom:calc(env(safe-area-inset-bottom,0px) + 9px); min-height:32px; padding:6px 9px; font-size:11px; }
    }
  `;
  document.head.appendChild(style);

  button = document.createElement('button');
  button.id = 'szInstallBtn';
  button.type = 'button';
  button.textContent = '⬇ تثبيت التطبيق';
  button.setAttribute('aria-label','تثبيت التطبيق');
  button.title = 'تثبيت التطبيق على الجهاز';
  (document.body || document.documentElement).appendChild(button);

  const registerWorker = () => {
    if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol)) {
      const scanner = path.includes('/s.scaner/');
      const swUrl = scanner ? './sw.js' : '../sw.js';
      const swScope = scanner ? './' : '../';
      navigator.serviceWorker.register(swUrl,{scope:swScope}).catch(()=>{});
    }
  };
  if (document.readyState === 'complete') registerWorker();
  else window.addEventListener('load',registerWorker,{once:true});

  window.addEventListener('beforeinstallprompt', event => {
    event.preventDefault();
    installEvent = event;
    if (!installed) button.style.display = 'inline-flex';
  });

  window.addEventListener('appinstalled', () => {
    installed = true;
    try { localStorage.setItem(installedKey,'1'); } catch (_) {}
    hide();
  });

  button.addEventListener('click', async () => {
    if (installed || standalone()) {
      installed = true;
      try { localStorage.setItem(installedKey,'1'); } catch (_) {}
      hide();
      return;
    }
    if (!installEvent) return;
    const promptEvent = installEvent;
    installEvent = null;
    button.disabled = true;
    try {
      await promptEvent.prompt();
      const choice = await promptEvent.userChoice;
      if (choice && choice.outcome === 'accepted') {
        installed = true;
        try { localStorage.setItem(installedKey,'1'); } catch (_) {}
        hide();
      } else {
        button.disabled = false;
      }
    } catch (_) {
      button.disabled = false;
    }
  });

  if ('getInstalledRelatedApps' in navigator) {
    navigator.getInstalledRelatedApps().then(apps => {
      if (apps && apps.length) {
        installed = true;
        try { localStorage.setItem(installedKey,'1'); } catch (_) {}
        hide();
      }
    }).catch(()=>{});
  }
})();