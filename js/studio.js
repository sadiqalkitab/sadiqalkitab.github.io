/* استوديو المسلسل القصير — عبقرينو */
(function(){
"use strict";
var $=function(id){return document.getElementById(id);};
var mode='text', raw='', proj=null, fileName='';
var STOP="من في على إلى عن أن إن كان كانت قال قالت هذا هذه ذلك التي الذي مع بين بعد قبل كل بعض ثم حتى لكن أو و يا ما لا هو هي هم أنا إنت انت نحن كانوا لما عندما فيه فيها به بها له لها قد لقد ولا وما وهو وهي ده دي إحنا احنا اللي اللي عشان كده كذلك أيضا أيضاً غير سوى حول دون منذ خلال ضد نحو".split(/\s+/);

function clean(t){
  return String(t||'').replace(/\r/g,'').replace(/\u00a0/g,' ')
    .replace(/[ \t]+/g,' ').replace(/\n{3,}/g,'\n\n').trim();
}
function splitSentences(t){
  var out=[],cur='';
  for(var i=0;i<t.length;i++){
    var c=t[i];
    if(c==='\n'){ if(cur.trim())out.push(cur.trim()); cur=''; continue; }
    cur+=c;
    if('.!?؟…'.indexOf(c)>-1 && cur.trim().length>1){ out.push(cur.trim()); cur=''; }
  }
  if(cur.trim())out.push(cur.trim());
  return out.filter(function(s){return s.replace(/[^\u0621-\u064A0-9]/g,'').length>2;});
}
function chunkScenes(sents,per){
  per=Math.max(1,per||3);
  var scenes=[];
  for(var i=0;i<sents.length;i+=per) scenes.push(sents.slice(i,i+per));
  return scenes;
}
function detectNames(t){
  var counts={},m;
  var r1=/(?:قال|قالت|صاح|صاحت|همس|همست|رد|ردت|سأل|سألت|أجاب|أجابت|نادى|نادت|صرخ|صرخت|ضحك|ضحكت)\s+([\u0621-\u064A]{3,15})/g;
  while((m=r1.exec(t))){counts[m[1]]=(counts[m[1]]||0)+2;}
  var r2=/(?:^|\n)\s*([\u0621-\u064A]{3,15})\s*[:：]/g;
  while((m=r2.exec(t))){counts[m[2]]=(counts[m[2]]||0)+3;}
  var r3=/يا\s+([\u0621-\u064A]{3,15})/g;
  while((m=r3.exec(t))){counts[m[1]]=(counts[m[1]]||0)+2;}
  var names=Object.keys(counts).filter(function(k){return STOP.indexOf(k)<0 && k.length>=3;});
  names.sort(function(a,b){return counts[b]-counts[a];});
  return names.slice(0,6);
}
function parseLines(sceneText,names){
  var out=[],sents=splitSentences(sceneText);
  sents.forEach(function(s){
    var d=s.match(/^([\u0621-\u064A][\u0621-\u064A\s]{1,18}?)\s*[:：]\s*(.+)$/);
    if(d){
      var who=d[1].trim();
      var known=names.indexOf(who)>-1;
      if(!known && names.length<4){ names.push(who); known=true; }
      if(known){ out.push({kind:'d',who:who,text:d[2].trim()}); return; }
    }
    var q=s.match(/^(?:قال|قالت|صاح|صاحت|همس|همست|رد|ردت|سأل|سألت|نادى|نادت)\s+([\u0621-\u064A]{3,15})\s*[:：,،]?\s*(.+)$/);
    if(q && names.indexOf(q[1])>-1){ out.push({kind:'d',who:q[1],text:q[2].trim()}); return; }
    out.push({kind:'n',who:'',text:s});
  });
  return out;
}
function buildFromText(text,title,nEps){
  text=clean(text);
  var names=detectNames(text);
  var sents=splitSentences(text);
  var scenes=chunkScenes(sents,Math.max(1,Math.ceil(sents.length/(Math.max(1,nEps)*3))));
  if(!scenes.length) return null;
  var lines=scenes.map(function(sc){return parseLines(sc.join(' '),names);});
  // جمع الأسماء الجديدة اللي ظهرت في الحوار
  lines.forEach(function(ls){ls.forEach(function(l){if(l.kind==='d'&&names.indexOf(l.who)<0)names.push(l.who);});});
  if(!names.length)names=['الراوي'];
  var per=Math.max(1,Math.ceil(lines.length/nEps)), eps=[];
  for(var i=0;i<nEps;i++){
    var part=lines.slice(i*per,(i+1)*per);
    if(!part.length)break;
    var first=part[0].filter(function(l){return l.kind==='n';})[0]||part[0][0];
    var t=first?first.text.split(' ').slice(0,5).join(' '):'';
    eps.push({n:eps.length+1,sub:t,scenes:part});
  }
  if(!title){
    var firstWords=(sents[0]||'').split(' ').slice(0,4).join(' ');
    title=firstWords||'مسلسل من غير اسم';
  }
  return {mode:'text',title:title,chars:names,episodes:eps,
    note:'اتقسم من نصك: '+sents.length+' جملة في '+lines.length+' مشهد.'};
}
function buildFromIdea(idea,title,nEps){
  idea=clean(idea);
  if(!idea) return null;
  var beats=['الافتتاحية','التعقيد','الذروة','الخاتمة'];
  var eps=[];
  for(var i=1;i<=nEps;i++){
    var sc=beats.map(function(b,k){
      return [{kind:'n',who:'',text:b+' — '+idea+' (اكتب هنا مشهد الحلقة '+i+'، اللحظة '+b+').'}];
    });
    eps.push({n:i,sub:beats[0]+' · '+idea.split(' ').slice(0,3).join(' '),scenes:sc});
  }
  return {mode:'idea',title:title||idea.split(' ').slice(0,4).join(' '),
    chars:['البطل','شخصية مساندة','الراوي'],episodes:eps,
    note:'ده مخطط حلقات من فكرتك: ٤ لحظات في كل حلقة، والمشاهد فاضية تكمّلها بنصك.'};
}

/* ---------- العرض ---------- */
function esc(s){return String(s).replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c];});}
function render(){
  if(!proj)return;
  $('stOut').hidden=false;
  $('stShowTitle').textContent=proj.title;
  $('stNEps').textContent=proj.episodes.length;
  var nsc=0,ndlg=0;
  proj.episodes.forEach(function(e){nsc+=e.scenes.length;e.scenes.forEach(function(s){s.forEach(function(l){if(l.kind==='d')ndlg++;});});});
  $('stNSc').textContent=nsc;
  $('stNCh').textContent=proj.chars.length;
  $('stModeNote').textContent=proj.note+(ndlg?(' منها '+ndlg+' سطر حوار.'):'');
  $('stChars').innerHTML=proj.chars.map(function(c,i){
    return '<span class="stchip">'+esc(c)+' <button type="button" class="stmini" data-ch="'+i+'">صوته</button></span>';
  }).join('');
  var box=$('stEpsBox'); box.innerHTML='';
  proj.episodes.forEach(function(ep,ei){
    var d=document.createElement('section');
    d.className='step';
    var h='<div class="steph"><b>الحلقة '+ep.n+'</b><span class="stsub">'+esc(ep.sub||'')+'</span>'+
      '<button type="button" class="stmini play" data-ep="'+ei+'">اسمع الحلقة</button></div><div class="stscenes">';
    ep.scenes.forEach(function(sc,si){
      h+='<div class="stscene"><div class="stscn">مشهد '+(si+1)+'</div>';
      sc.forEach(function(l){
        if(l.kind==='d')h+='<p class="stline d"><span class="stwho">'+esc(l.who)+':</span> '+esc(l.text)+'</p>';
        else h+='<p class="stline n">'+esc(l.text)+'</p>';
      });
      h+='</div>';
    });
    d.innerHTML=h+'</div>';
    box.appendChild(d);
  });
  $('stOut').scrollIntoView({behavior:'smooth',block:'start'});
}

/* ---------- الصوت ---------- */
var voices=[],curUtts=[];
function loadVoices(){
  if(!window.speechSynthesis)return;
  voices=speechSynthesis.getVoices()||[];
  var sel=$('stVoice'); if(!sel)return;
  var ar=voices.filter(function(v){return /^ar/i.test(v.lang);});
  sel.innerHTML='<option value="">أفضل صوت عربي متاح</option>'+
    ar.map(function(v,i){return '<option value="'+esc(v.name)+'">'+esc(v.name+' — '+v.lang)+'</option>';}).join('');
}
function pickVoice(){
  var want=$('stVoice').value;
  var ar=voices.filter(function(v){return /^ar/i.test(v.lang);});
  if(want){var f=ar.filter(function(v){return v.name===want;})[0];if(f)return f;}
  return ar.filter(function(v){return /EG|Egypt/i.test(v.lang+v.name);})[0]||ar[0]||voices[0]||null;
}
function stopSpeak(){ if(window.speechSynthesis){speechSynthesis.cancel();} curUtts=[]; }
function speak(text,opts){
  if(!window.speechSynthesis)return null;
  var u=new SpeechSynthesisUtterance(text);
  var v=pickVoice(); if(v)u.voice=v;
  u.lang=(v&&v.lang)||'ar-EG';
  u.rate=opts&&opts.rate||0.95;
  u.pitch=opts&&opts.pitch||1;
  speechSynthesis.speak(u);
  return u;
}
function speakEpisode(ei){
  if(!window.speechSynthesis){alert('المتصفح ده مش بيدعم القراءة الصوتية.');return;}
  stopSpeak();
  var ep=proj.episodes[ei]; if(!ep)return;
  speak('الحلقة '+ep.n,{rate:0.9,pitch:1.05});
  ep.scenes.forEach(function(sc){
    sc.forEach(function(l){
      if(l.kind==='d'){
        var idx=Math.max(0,proj.chars.indexOf(l.who));
        speak(l.who+' يقول: '+l.text,{rate:1,pitch:0.75+0.12*(idx%4)});
      } else speak(l.text,{rate:0.92,pitch:1});
    });
  });
}

/* ---------- PDF ---------- */
function printPDF(){
  if(!proj)return;
  var css='body{font-family:"Amiri","Noto Naskh Arabic",serif;direction:rtl;line-height:1.9;color:#111;margin:24px}'+
    'h1{font-size:24px;color:#12283F;border-bottom:2px solid #C9A227;padding-bottom:8px}'+
    'h2{font-size:18px;color:#12283F;margin:22px 0 8px}.sc{margin:0 0 14px}'+
    '.sn{font-weight:700;color:#8a6a2f;font-size:13px;margin:10px 0 4px}'+
    'p{margin:0 0 6px}.d{color:#12283F}.who{font-weight:700}.n{color:#333}'+
    '.meta{font-size:12px;color:#666}@page{size:A5;margin:14mm}';
  var h='<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><title>'+esc(proj.title)+'</title><style>'+css+'</style></head><body>';
  h+='<h1>'+esc(proj.title)+'</h1><p class="meta">مسلسل قصير — '+proj.episodes.length+' حلقات · '+esc(proj.chars.join('، '))+'</p>';
  proj.episodes.forEach(function(ep){
    h+='<h2>الحلقة '+ep.n+(ep.sub?' — '+esc(ep.sub):'')+'</h2>';
    ep.scenes.forEach(function(sc,si){
      h+='<div class="sc"><div class="sn">مشهد '+(si+1)+'</div>';
      sc.forEach(function(l){
        if(l.kind==='d')h+='<p class="d"><span class="who">'+esc(l.who)+':</span> '+esc(l.text)+'</p>';
        else h+='<p class="n">'+esc(l.text)+'</p>';
      });
      h+='</div>';
    });
  });
  h+='</body></html>';
  var w=window.open('','_blank');
  if(!w){alert('المتصفح منع فتح نافذة الطباعة. اسمح بالنوافذ المنبثقة وجرّب تاني.');return;}
  w.document.open();w.document.write(h);w.document.close();
  setTimeout(function(){try{w.focus();w.print();}catch(e){}},350);
}
function plainText(){
  if(!proj)return '';
  var out=proj.title+'\n'+proj.episodes.length+' حلقات\n\n';
  proj.episodes.forEach(function(ep){
    out+='الحلقة '+ep.n+(ep.sub?' — '+ep.sub:'')+'\n';
    ep.scenes.forEach(function(sc,si){
      out+='\n[مشهد '+(si+1)+']\n';
      sc.forEach(function(l){ out+=(l.kind==='d'?(l.who+': '):'')+l.text+'\n'; });
    });
    out+='\n';
  });
  return out;
}
function downloadTxt(){
  var t=plainText(); if(!t)return;
  var a=document.createElement('a');
  a.href=URL.createObjectURL(new Blob([t],{type:'text/plain;charset=utf-8'}));
  a.download=(proj.title||'مسلسل')+'.txt';
  document.body.appendChild(a);a.click();a.remove();
}
function sendToAmr(){
  if(!proj)return;
  var body='مسلسل قصير: '+proj.title+'\n'+proj.episodes.length+' حلقات\n\n'+plainText().slice(0,1400);
  var sub='مسلسل قصير: '+proj.title;
  var mail='mailto:amrali539211@gmail.com?subject='+encodeURIComponent(sub)+'&body='+encodeURIComponent(body);
  var wa='https://wa.me/201141434016?text='+encodeURIComponent(body.slice(0,900));
  var w=window.open('','_blank','width=420,height=560');
  if(!w){location.href=mail;return;}
  w.document.open();
  w.document.write('<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><title>ابعتها لعمرو</title>'+
    '<style>body{font-family:system-ui,sans-serif;direction:rtl;padding:18px;line-height:1.9;background:#FBF7EC;color:#12283F}'+
    'a{display:block;padding:12px;margin:8px 0;border-radius:12px;text-decoration:none;text-align:center;font-weight:700}'+
    '.a1{background:#C9A227;color:#12283F}.a2{background:#12283F;color:#F3E8D2}small{color:#555}</style></head><body>'+
    '<h3>ابعتها لعمرو</h3><small>'+esc(proj.title)+' — '+proj.episodes.length+' حلقات</small>'+
    '<a class="a1" href="'+esc(mail)+'">إيميل (فيه نص المسلسل)</a>'+
    '<a class="a2" href="'+esc(wa)+'" target="_blank" rel="noopener">واتساب (أول ٩٠٠ حرف)</a>'+
    '<small>النص كامل معاك: زرار «حمّل نص» بينزّله، و«PDF» بيطلع نسخة مطبوعة.</small>'+
    '</body></html>');
  w.document.close();
}

/* ---------- قراءة الملفات ---------- */
function readAsText(f){
  return new Promise(function(res,rej){
    var r=new FileReader();
    r.onload=function(){res(String(r.result||''));};
    r.onerror=function(){rej(r.error||new Error('read'));};
    r.readAsText(f,'utf-8');
  });
}
async function unzipEntry(buf,name){
  var dv=new DataView(buf),u8=new Uint8Array(buf),eocd=-1;
  for(var k=u8.length-22;k>=0&&k>u8.length-70000;k--){ if(dv.getUint32(k,true)===0x06054b50){eocd=k;break;} }
  if(eocd<0)throw new Error('zip');
  var count=dv.getUint16(eocd+10,true),off=dv.getUint32(eocd+16,true),p=off;
  for(var n=0;n<count;n++){
    if(dv.getUint32(p,true)!==0x02014b50)break;
    var method=dv.getUint16(p+10,true),csize=dv.getUint32(p+20,true);
    var nlen=dv.getUint16(p+28,true),elen=dv.getUint16(p+30,true),clen=dv.getUint16(p+32,true);
    var lho=dv.getUint32(p+42,true);
    var nm=new TextDecoder().decode(u8.subarray(p+46,p+46+nlen));
    if(nm===name){
      var lnl=dv.getUint16(lho+26,true),lel=dv.getUint16(lho+28,true);
      var start=lho+30+lnl+lel,data=u8.subarray(start,start+csize);
      if(method===0)return new TextDecoder().decode(data);
      if(method!==8)throw new Error('zip method');
      if(typeof DecompressionStream!=='function')throw new Error('no DecompressionStream');
      var out=await new Response(new Blob([data]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer();
      return new TextDecoder().decode(out);
    }
    p+=46+nlen+elen+clen;
  }
  throw new Error('zip entry');
}
async function docxText(f){
  var xml=await unzipEntry(await f.arrayBuffer(),'word/document.xml');
  return xml.replace(/<w:p[ >]/g,'\n<w:p ').replace(/<w:tab\/>/g,' ').replace(/<w:br\/>/g,'\n')
    .replace(/<[^>]+>/g,'').replace(/&amp;/g,'&').replace(/&lt;/g,'<').replace(/&gt;/g,'>')
    .replace(/&quot;/g,'"').replace(/&#(\d+);/g,function(_,d){return String.fromCharCode(+d);});
}
function loadScript(src){
  return new Promise(function(res,rej){
    var s=document.createElement('script');s.src=src;s.onload=res;s.onerror=function(){rej(new Error('load'));};
    document.head.appendChild(s);
  });
}
async function pdfText(f){
  if(!window.pdfjsLib){
    await loadScript('https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js');
    if(window.pdfjsLib)window.pdfjsLib.GlobalWorkerOptions.workerSrc='https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
  }
  var pdf=await window.pdfjsLib.getDocument({data:new Uint8Array(await f.arrayBuffer())}).promise;
  var out=[],n=Math.min(pdf.numPages,40);
  for(var i=1;i<=n;i++){
    var page=await pdf.getPage(i),tc=await page.getTextContent();
    out.push(tc.items.map(function(it){return it.str;}).join(' '));
  }
  return out.join('\n');
}

/* ---------- ربط ---------- */
function setMode(m){
  mode=m;
  Array.prototype.forEach.call(document.querySelectorAll('.sttab'),function(b){b.classList.toggle('on',b.getAttribute('data-mode')===m);});
  Array.prototype.forEach.call(document.querySelectorAll('.stpane'),function(p){p.hidden=p.getAttribute('data-pane')!==m;});
}
function status(t){$('stStatus').textContent=t||'';}
function go(){
  var n=+($('stEps').value||4), title=$('stTitle').value.trim();
  status('بنشتغل…');
  var job;
  if(mode==='idea') job=Promise.resolve(buildFromIdea($('stIdea').value,title,n));
  else if(mode==='file'){
    var f=$('stFile').files[0];
    if(!f){status('اختار ملف الأول.');return;}
    job=(f.name.toLowerCase().endsWith('.pdf')?pdfText(f):(f.name.toLowerCase().endsWith('.docx')?docxText(f):readAsText(f)))
      .then(function(t){return buildFromText(t,title,n);})
      .catch(function(e){status('مقدرتش أقرا الملف ('+e.message+'). جرّب تلصق النص بدل الملف.');return null;});
  } else {
    job=Promise.resolve(buildFromText($('stText').value,title,n));
  }
  job.then(function(p){
    if(!p){ if(!$('stStatus').textContent)status('مفيش نص كفاية. اكتب فقرة على الأقل.'); return; }
    proj=p; status('تم.');
    try{localStorage.setItem('abq_studio',JSON.stringify({title:$('stTitle').value,n:n,mode:mode,text:$('stText').value,idea:$('stIdea').value}));}catch(e){}
    render();
  });
}
document.addEventListener('DOMContentLoaded',function(){
  Array.prototype.forEach.call(document.querySelectorAll('.sttab'),function(b){
    b.addEventListener('click',function(){setMode(b.getAttribute('data-mode'));});
  });
  $('stGo').addEventListener('click',go);
  $('stDemo').addEventListener('click',function(){
    setMode('text');
    $('stText').value='في آخر الليل دقّ التليفون في بيت سلمى. سلمى: مين اللي بيتكلم في الوقت ده؟\n'+
      'صوت غريب: أنا جارتك الجديدة، الشقة اللي تحت. سلمى: إحنا عايشين في الدور الأرضي.\n'+
      'سكت الصوت لحظة، وبعدها قال: عارفة. سلمى قفلت الخط وجريت على الشباك، مالقيتش غير عربية واقفة في الضلمة.\n'+
      'في الصبح لقت شنطة على الباب فيها خطابات باسم جدها اللي مات من عشرين سنة.';
    $('stTitle').value='الشنطة';
    go();
  });
  $('stOut').addEventListener('click',function(e){
    var t=e.target;
    if(t.getAttribute&&t.getAttribute('data-ep')!==null&&t.getAttribute('data-ep')!==undefined&&t.classList.contains('play')){
      speakEpisode(+t.getAttribute('data-ep'));
    } else if(t.getAttribute&&t.getAttribute('data-ch')!==null){
      var i=+t.getAttribute('data-ch'),name=proj.chars[i];
      stopSpeak(); speak(name+' يقول: جرب صوتي كده.',{pitch:0.75+0.12*(i%4)});
    }
  });
  $('stPrint').addEventListener('click',printPDF);
  $('stTxt').addEventListener('click',downloadTxt);
  $('stSend').addEventListener('click',sendToAmr);
  if(window.speechSynthesis){loadVoices();speechSynthesis.onvoiceschanged=loadVoices;}
  try{
    var saved=JSON.parse(localStorage.getItem('abq_studio')||'null');
    if(saved){
      if(saved.text)$('stText').value=saved.text;
      if(saved.idea)$('stIdea').value=saved.idea;
      if(saved.title)$('stTitle').value=saved.title;
      if(saved.n)$('stEps').value=String(saved.n);
      if(saved.mode)setMode(saved.mode);
    }
  }catch(e){}
});
window.ABQ_STUDIO={buildFromText:buildFromText,buildFromIdea:buildFromIdea,splitSentences:splitSentences,detectNames:detectNames,plainText:plainText,getProject:function(){return proj;}};
})();
