/* بوابة الحساب: الدخول والتسجيل مقفولين لحد ما مفاتيح Supabase بتاعة عبقرينو تتحط في js/config.js */
(function(){
"use strict";
function ready(){
  var cfg=window.ABQ_SB||window.MORO_SB||{};
  var on=!!(cfg.url&&cfg.key&&window.ABQ_AUTH_ON!==false);
  /* لو رجع من لينك تأكيد الإيميل على أي صفحة: خزّن الجلسة من الـhash */
  if(on&&location.hash.indexOf('access_token')>-1){
    try{
      var p={};location.hash.replace(/^#/,'').split('&').forEach(function(kv){var i=kv.indexOf('=');if(i>0)p[decodeURIComponent(kv.slice(0,i))]=decodeURIComponent(kv.slice(i+1));});
      if(p.access_token){
        localStorage.setItem('moro_session',JSON.stringify({access_token:p.access_token,refresh_token:p.refresh_token||null,got_at:Date.now(),user:null}));
        history.replaceState(null,'',location.pathname+location.search);
        location.reload();
        return;
      }
    }catch(e){}
  }
  if(on)return;
  var MSG='الحساب والتسجيل هيتفتحوا قريب. لحد ساعتها المكتبة والألعاب والأدوات كلها شغالة من غير تسجيل، وأي طلب تقدر تبعته من صفحة «تواصل معنا» أو واتساب.';
  function note(){
    var sh=document.getElementById('account');
    if(!sh||sh.getAttribute('data-gated'))return;
    sh.setAttribute('data-gated','1');
    var f=document.getElementById('acForm'),s=document.getElementById('acSigned');
    if(f)f.hidden=true;
    if(s)s.hidden=true;
    var d=document.createElement('p');
    d.className='gnote';d.style.cssText='background:#FBF7EC;border:1px solid #e6dfcd;border-radius:12px;padding:12px;margin:10px 0;color:#12283F;font-weight:700';
    d.textContent=MSG;
    var host=document.getElementById('acForm');
    if(host&&host.parentNode) host.parentNode.insertBefore(d,host);
    else sh.appendChild(d);
  }
  window.MoroAccount=window.MoroAccount||{open:function(){
    var sh=document.getElementById('account');
    if(sh&&location.pathname.indexOf('services')>-1){sh.hidden=false;note();return;}
    alert(MSG);
  }};
  document.addEventListener('DOMContentLoaded',note);
  if(document.readyState!=='loading')note();
}
ready();
})();
