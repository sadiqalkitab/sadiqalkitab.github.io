/* بوابة الحساب — الدخول والتسجيل شغالين على Supabase (مشروع عبقرينو) */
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
}
ready();
})();
