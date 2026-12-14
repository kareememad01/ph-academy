(() => {
  const KEY = 'teryaq-install-dismissed';
  if (localStorage.getItem(KEY)) return;
  if (window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone) return;
  let deferred = null;
  const en = () => localStorage.getItem('teryaq-lang') === 'en';
  function remember() { try { localStorage.setItem(KEY, '1'); } catch (e) {} }
  function hide(bar) { remember(); if (bar) bar.remove(); }
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    if (localStorage.getItem(KEY) || document.getElementById('install-bar')) return;
    deferred = e;
    const bar = document.createElement('div');
    bar.id = 'install-bar';
    bar.style.cssText = 'position:fixed;bottom:84px;left:16px;right:16px;max-width:480px;margin:0 auto;z-index:9998;display:flex;align-items:center;gap:10px;padding:12px 14px;border-radius:16px;background:#fff;color:#0f172a;border:1px solid rgba(15,23,42,.12);box-shadow:0 16px 40px rgba(0,0,0,.22);font-weight:700';
    const label = document.createElement('span');
    label.style.cssText = 'flex:1;line-height:1.5';
    label.textContent = en() ? 'Install Teryaq on your home screen' : 'ثبّت ترياق على الشاشة الرئيسية';
    const install = document.createElement('button');
    install.textContent = en() ? 'Install' : 'تثبيت';
    install.style.cssText = 'flex:none;border:0;border-radius:999px;padding:9px 16px;background:#0284c7;color:#fff;font-weight:900;cursor:pointer';
    install.onclick = async () => {
      hide(bar);
      if (!deferred) return;
      deferred.prompt();
      try { await deferred.userChoice; } catch (err) {}
      deferred = null;
    };
    const close = document.createElement('button');
    close.textContent = '×';
    close.setAttribute('aria-label', en() ? 'Dismiss' : 'إغلاق');
    close.style.cssText = 'flex:none;border:0;background:transparent;color:#64748b;font-size:22px;line-height:1;cursor:pointer;padding:4px';
    close.onclick = () => hide(bar);
    bar.append(label, install, close);
    document.body.appendChild(bar);
  });
  window.addEventListener('appinstalled', () => hide(document.getElementById('install-bar')));
})();
