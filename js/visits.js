/* عدّاد زيارات عبقرينو — بيبعت صفحة + وقت بس، من غير أي بيانات شخصية ولا كوكيز تتبع */
(function(){
"use strict";
var SB={url:"https://lkiilwwzovywsuxcmvqd.supabase.co",key:"sb_publishable_5B5vdAqbBDVgtIlQguzt-Q_wpLUWAgP"};
if(!SB.url||!SB.key)return;
var page=(location.pathname||"/").replace(/^\/+/,"")||"index.html";
try{
  if(sessionStorage.getItem("abq_v"))return;
  sessionStorage.setItem("abq_v","1");
}catch(e){}
function send(){
  try{
    fetch(SB.url+"/rest/v1/visits",{
      method:"POST",
      headers:{apikey:SB.key,Authorization:"Bearer "+SB.key,"Content-Type":"application/json",Prefer:"return=minimal"},
      body:JSON.stringify({page:page}),
      keepalive:true
    }).catch(function(){});
  }catch(e){}
}
if(document.readyState==="complete")send(); else window.addEventListener("load",send);
})();
