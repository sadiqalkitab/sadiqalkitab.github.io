(function(){
  var me = document.currentScript;
  var base = me ? me.src.slice(0, me.src.lastIndexOf('/') + 1) : './';
  var standalone = (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) || window.navigator.standalone === true;
  if ('serviceWorker' in navigator) {
    window.addEventListener('load', function(){
      navigator.serviceWorker.register(base + 'sw.js', {scope: base}).catch(function(){});
    });
  }
  if (standalone) { document.documentElement.setAttribute('data-pwa-installed','1'); return; }

  var ua = navigator.userAgent || '';
  var inApp = /FBAN|FBAV|FB_IAB|Instagram|WhatsApp|Telegram|Twitter|Line\/|MicroMessenger|Snapchat/i.test(ua);
  var isIOS = /iPad|iPhone|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  var isAndroid = /Android/i.test(ua);

  var deferred = null, btn = null, modal = null;

  function openInBrowser(){
    var here = location.href;
    if (isAndroid) {
      var u = here.replace(/^https?:\/\//, '');
      location.href = 'intent://' + u + '#Intent;scheme=https;package=com.android.chrome;end';
    } else {
      copy(here);
      alert('اتنسخ اللينك. افتح كروم أو سفاري والصقه في الشريط فوق.');
    }
  }
  function copy(txt){
    try {
      if (navigator.clipboard) { navigator.clipboard.writeText(txt); return true; }
      var t = document.createElement('textarea'); t.value = txt; document.body.appendChild(t); t.select();
      document.execCommand('copy'); t.remove(); return true;
    } catch(e){ return false; }
  }
  function steps(){
    if (isIOS) return [
      'دوس على زرار «مشاركة» في سفاري (المربع اللي فيه سهم لفوق).',
      'اختار «إضافة إلى الشاشة الرئيسية».',
      'دوس «إضافة» — هيظهر أيقونة عبقرينو مع تطبيقاتك.'
    ];
    if (isAndroid) return [
      'دوس على النقط التلاتة ⋮ فوق على اليمين في كروم.',
      'اختار «تثبيت التطبيق» أو «إضافة إلى الشاشة الرئيسية».',
      'أكّد — هيظهر أيقونة عبقرينو مع تطبيقاتك.'
    ];
    return [
      'في كروم أو إيدج: دوس على أيقونة التثبيت في شريط العنوان، أو ⋮ ← «تثبيت عبقرينو».',
      'في سفاري ماك: قائمة «ملف» ← «إضافة إلى Dock».'
    ];
  }
  function closeModal(){ if (modal) { modal.remove(); modal = null; } }
  function showModal(){
    closeModal();
    modal = document.createElement('div');
    modal.className = 'pwa-modal';
    var list = steps().map(function(s){ return '<li>' + s + '</li>'; }).join('');
    var msg = inApp
      ? '<p class="pwa-warn">إنت فاتح الصفحة من متصفح جوه تطبيق (فيسبوك/انستجرام/واتساب)، والتثبيت مش بيشتغل من هنا. افتح الصفحة في كروم أو سفاري الأول.</p><button type="button" class="pwa-go" id="pwaOpen">افتح في المتصفح</button>'
      : '<ol>' + list + '</ol>';
    modal.innerHTML = '<div class="pwa-card" role="dialog" aria-modal="true" aria-label="تثبيت التطبيق">' +
      '<button type="button" class="pwa-close" aria-label="إغلاق">✕</button>' +
      '<h3>ثبّت «عبقرينو» على شاشتك</h3>' + msg +
      '<button type="button" class="pwa-copy">نسخ اللينك</button>' +
      '</div>';
    document.body.appendChild(modal);
    modal.addEventListener('click', function(e){ if (e.target === modal) closeModal(); });
    modal.querySelector('.pwa-close').addEventListener('click', closeModal);
    modal.querySelector('.pwa-copy').addEventListener('click', function(){
      copy(location.href); this.textContent = 'اتنسخ ✓';
    });
    var op = modal.querySelector('#pwaOpen');
    if (op) op.addEventListener('click', openInBrowser);
  }
  function install(){
    if (deferred) { deferred.prompt(); deferred.userChoice.then(function(){ deferred = null; hideBar(); }); }
    else showModal();
  }
  function hideBar(){ if (btn) { btn.remove(); btn = null; } }
  function dismissed(){
    try { var t = parseInt(localStorage.getItem('pwa_dismiss') || '0', 10); return t && (Date.now() - t) < 7*24*3600*1000; } catch(e){ return false; }
  }
  function showBar(){
    if (btn || dismissed() || document.documentElement.getAttribute('data-pwa-installed') === '1') return;
    btn = document.createElement('div');
    btn.className = 'pwa-bar';
    btn.innerHTML = '<span class="pwa-ic" aria-hidden="true">⤓</span><span class="pwa-tx">ثبّت عبقرينو على شاشتك</span>' +
      '<button type="button" class="pwa-go">تثبيت</button><button type="button" class="pwa-x" aria-label="إغلاق">✕</button>';
    var host = document.querySelector('header.site');
    if (host && host.parentNode) host.parentNode.insertBefore(btn, host.nextSibling);
    else document.body.insertBefore(btn, document.body.firstChild);
    btn.querySelector('.pwa-go').addEventListener('click', install);
    btn.querySelector('.pwa-x').addEventListener('click', function(){
      try { localStorage.setItem('pwa_dismiss', String(Date.now())); } catch(e){}
      hideBar();
    });
  }
  window.addEventListener('beforeinstallprompt', function(e){ e.preventDefault(); deferred = e; });
  window.addEventListener('appinstalled', function(){ document.documentElement.setAttribute('data-pwa-installed','1'); hideBar(); closeModal(); });
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', showBar); else showBar();
})();
