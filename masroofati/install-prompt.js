/* Sarmad Zon — PWA install prompt v10
   Android/Chrome/Edge: native install via beforeinstallprompt
   iPhone/iPad: step-by-step sheet (Safari has no install API)
   Header button: any element with [data-install-btn] appears automatically when install is possible. */
(function () {
  'use strict';
  var D = document, W = window, UA = navigator.userAgent;
  var P = 'pwa_' + location.pathname.replace(/[^\w]+/g, '_') + '_';
  function get(k) { try { return localStorage.getItem(P + k); } catch (e) { return null; } }
  function set(k, v) { try { localStorage.setItem(P + k, v); } catch (e) {} }

  var isIOS = /iPad|iPhone|iPod/.test(UA) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  var isPad = /iPad/.test(UA) || (isIOS && !/iPhone|iPod/.test(UA));
  var inApp = /FBAN|FBAV|Instagram|Line\/|MicroMessenger|Snapchat|TikTok|musical_ly/i.test(UA);
  function standalone() {
    return (W.matchMedia && W.matchMedia('(display-mode: standalone)').matches) || navigator.standalone === true;
  }

  var dp = null, el = null, timer = null;

  function mode() {
    if (standalone()) return null;
    if (dp) return 'android';
    if (isIOS) return inApp ? 'ios-app' : 'ios';
    return null;
  }
  function snoozed() { var u = +get('until'); return !!u && Date.now() < u; }
  function snooze() { var n = (+get('n') || 0) + 1; set('n', n); set('until', Date.now() + (n > 1 ? 14 : 3) * 864e5); }

  function meta() {
    var q = function (s) { return D.querySelector(s); };
    var t = q('meta[name="apple-mobile-web-app-title"]'), i = q('link[rel="apple-touch-icon"]') || q('link[rel="icon"]'), c = q('meta[name="theme-color"]');
    return {
      name: (t && t.content) || D.title.split('|')[0].trim() || 'التطبيق',
      icon: i ? i.href : '',
      color: (c && c.content) || '#17623f'
    };
  }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }

  var SV = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">';
  var SHARE = SV + '<path d="M12 3v12M8 7l4-4 4 4"/><path d="M6 11H5a1 1 0 0 0-1 1v8a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-8a1 1 0 0 0-1-1h-1"/></svg>';
  var PLUS = SV + '<rect x="4" y="4" width="16" height="16" rx="3"/><path d="M12 8v8M8 12h8"/></svg>';
  var CLOSE = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>';
  var ARROW = '<svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 4v14M6 13l6 6 6-6"/></svg>';

  function css() {
    if (D.getElementById('pwai-css')) return;
    var s = D.createElement('style'); s.id = 'pwai-css';
    s.textContent =
      '.pwai{position:fixed;left:0;right:0;bottom:0;z-index:2147483000;display:flex;justify-content:center;padding:0 12px calc(12px + env(safe-area-inset-bottom,0px));pointer-events:none;font-family:inherit;direction:rtl}' +
      '.pwai-card{position:relative;pointer-events:auto;width:min(460px,100%);padding:22px 18px 16px;border-radius:26px;background:#fff;color:#20382c;box-shadow:0 -6px 50px rgba(16,43,27,.28),0 0 0 1px rgba(23,98,63,.08);transform:translateY(125%);opacity:0;transition:transform .5s cubic-bezier(.2,.9,.25,1),opacity .35s}' +
      '.pwai.on .pwai-card{transform:none;opacity:1}' +
      '.pwai-x{position:absolute;top:12px;left:12px;width:32px;height:32px;padding:0;border:0;border-radius:50%;background:#eef3ef;color:#52685a;display:grid;place-items:center;cursor:pointer}' +
      '.pwai-head{display:flex;gap:14px;align-items:center;padding-left:30px}' +
      '.pwai-ico{width:60px;height:60px;border-radius:16px;flex:none;object-fit:cover;box-shadow:0 6px 16px rgba(23,98,63,.25)}' +
      '.pwai h2{margin:0;font-size:18px;font-weight:800;line-height:1.5;color:var(--pwai)}' +
      '.pwai p{margin:2px 0 0;font-size:13px;line-height:1.7;color:#65756a}' +
      '.pwai-perks{list-style:none;display:flex;flex-wrap:wrap;gap:6px;margin:14px 0 0;padding:0}' +
      '.pwai-perks li{font-size:12px;font-weight:700;color:var(--pwai);background:#eaf4ee;border-radius:99px;padding:3px 11px}' +
      '.pwai-steps{list-style:none;margin:14px 0 0;padding:0;counter-reset:s;display:grid;gap:10px}' +
      '.pwai-steps li{counter-increment:s;display:flex;align-items:center;gap:11px;font-size:14px;line-height:1.7;background:#f6faf7;border-radius:14px;padding:10px 12px}' +
      '.pwai-steps li:before{content:counter(s);flex:none;width:26px;height:26px;border-radius:50%;background:var(--pwai);color:#fff;font-weight:800;font-size:13px;display:grid;place-items:center}' +
      '.pwai-steps svg{width:20px;height:20px;vertical-align:-5px;margin:0 3px;color:#2474c5}' +
      '.pwai-act{display:flex;gap:10px;margin-top:16px}' +
      '.pwai-go{flex:1;min-height:50px;border:0;border-radius:14px;background:var(--pwai);color:#fff;font-weight:800;font-size:16px;cursor:pointer;box-shadow:0 8px 18px rgba(23,98,63,.28)}' +
      '.pwai-later{min-height:50px;padding:0 18px;border:0;border-radius:14px;background:transparent;color:#718276;font-weight:700;font-size:15px;cursor:pointer}' +
      '.pwai-arrow{display:flex;justify-content:center;margin-top:10px;color:#d5a344;animation:pwaiB 1.4s ease-in-out infinite}' +
      '@keyframes pwaiB{50%{transform:translateY(6px)}}' +
      '.pwai button:focus-visible{outline:3px solid #d5a344;outline-offset:2px}' +
      '@media(prefers-reduced-motion:reduce){.pwai-card{transition:opacity .2s}.pwai-arrow{animation:none}}';
    D.head.appendChild(s);
  }

  function build(m) {
    var a = meta(), title, sub, steps = '', go, arrow = '';
    if (m === 'android') {
      title = 'ثبّت ' + a.name + ' على جهازك';
      sub = 'افتحه بنقرة من شاشتك الرئيسية مثل أي تطبيق.';
      go = 'تثبيت التطبيق';
    } else if (m === 'ios') {
      title = 'أضف ' + a.name + ' إلى الشاشة الرئيسية';
      sub = 'ثلاث خطوات بسيطة وتجده بين تطبيقاتك.';
      go = 'فهمت';
      steps = '<ol class="pwai-steps"><li><span>اضغط زر المشاركة ' + SHARE + ' ' + (isPad ? 'أعلى الشاشة' : 'أسفل الشاشة') + '</span></li>' +
        '<li><span>مرّر للأسفل واختر «إضافة إلى الشاشة الرئيسية» ' + PLUS + '</span></li>' +
        '<li><span>اضغط «إضافة» في أعلى النافذة</span></li></ol>';
      if (!isPad) arrow = '<div class="pwai-arrow" aria-hidden="true">' + ARROW + '</div>';
    } else {
      title = 'افتح ' + a.name + ' في Safari';
      sub = 'هذا المتصفح لا يدعم تثبيت التطبيقات.';
      go = 'نسخ الرابط';
      steps = '<ol class="pwai-steps"><li><span>انسخ الرابط من الزر أدناه</span></li>' +
        '<li><span>الصقه في Safari</span></li>' +
        '<li><span>اضغط المشاركة ' + SHARE + ' ثم «إضافة إلى الشاشة الرئيسية»</span></li></ol>';
    }
    el = D.createElement('div');
    el.className = 'pwai';
    el.setAttribute('role', 'dialog');
    el.setAttribute('aria-labelledby', 'pwai-t');
    el.dir = 'rtl';
    el.style.setProperty('--pwai', a.color);
    el.innerHTML =
      '<div class="pwai-card"><button type="button" class="pwai-x" aria-label="إغلاق">' + CLOSE + '</button>' +
      '<div class="pwai-head">' + (a.icon ? '<img class="pwai-ico" src="' + esc(a.icon) + '" alt="">' : '') +
      '<div><h2 id="pwai-t">' + esc(title) + '</h2><p>' + sub + '</p></div></div>' +
      '<ul class="pwai-perks"><li>✓ سريع</li><li>✓ يعمل بدون إنترنت</li><li>✓ بدون متجر تطبيقات</li></ul>' +
      steps +
      '<div class="pwai-act"><button type="button" class="pwai-go">' + go + '</button><button type="button" class="pwai-later">لاحقاً</button></div>' +
      arrow + '</div>';
    var img = el.querySelector('.pwai-ico');
    if (img) img.onerror = function () { img.remove(); };
    el.querySelector('.pwai-x').onclick = el.querySelector('.pwai-later').onclick = function () { hide(true); };
    el.querySelector('.pwai-go').onclick = function () {
      if (m === 'android') install();
      else if (m === 'ios-app') copy(this);
      else hide(true);
    };
  }

  function show() {
    var m = mode();
    if (el || !m) return;
    css(); build(m);
    D.body.appendChild(el);
    var e = el;
    requestAnimationFrame(function () {
      requestAnimationFrame(function () {
        e.classList.add('on');
        var g = e.querySelector('.pwai-go');
        if (g && g.focus) g.focus({ preventScroll: true });
      });
    });
  }

  function hide(sn) {
    if (!el) return;
    if (sn) snooze();
    var e = el; el = null;
    e.classList.remove('on');
    setTimeout(function () { if (e.parentNode) e.parentNode.removeChild(e); }, 450);
  }

  function install() {
    if (!dp) return;
    var p = dp; dp = null;
    hide(false);
    p.prompt();
    return p.userChoice.then(function (r) {
      if (r.outcome !== 'accepted') snooze();
      sync();
    }).catch(function () {});
  }

  function copy(btn) {
    var u = location.href.split('#')[0];
    var done = function () { btn.textContent = 'تم النسخ ✓'; };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(u).then(done, function () {});
    } else {
      var t = D.createElement('textarea');
      t.value = u; D.body.appendChild(t); t.select();
      try { D.execCommand('copy'); done(); } catch (e) {}
      D.body.removeChild(t);
    }
  }

  function open() {
    var m = mode();
    if (m === 'android') install();
    else if (m) show();
  }

  function sync() {
    var on = !!mode(), b = D.querySelectorAll('[data-install-btn]');
    for (var i = 0; i < b.length; i++) b[i].hidden = !on;
  }

  function schedule() {
    clearTimeout(timer);
    if (snoozed() || !mode()) return;
    timer = setTimeout(function () { if (!snoozed() && mode() && !el) show(); }, 2500);
  }

  W.addEventListener('beforeinstallprompt', function (e) { e.preventDefault(); dp = e; sync(); schedule(); });
  W.addEventListener('appinstalled', function () { dp = null; hide(false); sync(); });
  D.addEventListener('keydown', function (e) { if (e.key === 'Escape' && el) hide(true); });
  D.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-install-btn]');
    if (b) { e.preventDefault(); open(); }
  });
  D.addEventListener('DOMContentLoaded', function () { sync(); schedule(); });

  W.PWAInstall = { open: open, canInstall: function () { return !!mode(); } };
})();