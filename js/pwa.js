(function(){
  var me = document.currentScript;
  var base = me ? me.src.slice(0, me.src.lastIndexOf('/') + 1) : './';
  if ('serviceWorker' in navigator) {
    window.addEventListener('load', function(){
      navigator.serviceWorker.register(base + 'sw.js', {scope: base}).catch(function(){});
    });
  }
  var deferred = null, banner = null;
  function hide(){ if (banner) banner.remove(); banner = null; }
  function show(){
    if (banner || document.body.dataset.pwaInstalled === '1') return;
    banner = document.createElement('div');
    banner.className = 'pwa-banner';
    banner.innerHTML = '<span>ثبّت «عبقرينو» على شاشتك للوصول السريع</span><button type="button" class="pwa-go">تثبيت</button><button type="button" class="pwa-x" aria-label="إغلاق">✕</button>';
    document.body.appendChild(banner);
    banner.querySelector('.pwa-go').addEventListener('click', function(){
      if (!deferred) { hide(); return; }
      deferred.prompt();
      deferred.userChoice.then(function(){ deferred = null; hide(); });
    });
    banner.querySelector('.pwa-x').addEventListener('click', hide);
  }
  window.addEventListener('beforeinstallprompt', function(e){ e.preventDefault(); deferred = e; show(); });
  window.addEventListener('appinstalled', function(){ document.body.dataset.pwaInstalled = '1'; hide(); });
})();
