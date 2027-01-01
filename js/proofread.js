/* تدقيق — Arabic proofreading, runs fully in the browser. No API. */
(function () {
  "use strict";

  var DICT = {
    "انشاء الله": ["إن شاء الله", "همزة قطع + فصل الكلمتين"],
    "إنشاء الله": ["إن شاء الله", "الصواب فصل «إن» عن «شاء»"],
    "لاكن": ["لكن", "تُكتب بدون ألف"],
    "هاذا": ["هذا", "اسم إشارة بالألف دون همزة"],
    "هاذه": ["هذه", "اسم إشارة بالهاء"],
    "هاذي": ["هذه", "اسم إشارة بالهاء"],
    "الذى": ["الذي", "الياء في آخر الاسم الموصول"],
    "التي": ["التي", ""],
    "إلي": ["إلى", "ألف مقصورة في حرف الجر"],
    "إليك": ["إليك", ""],
    "شئ": ["شيء", "الهمزة على السطر في آخر الكلمة"],
    "شيئ": ["شيء", "الهمزة على السطر بعد ياء ساكنة"],
    "مسئول": ["مسؤول", "واو بعد الهمزة"],
    "مسئولية": ["مسؤولية", "واو بعد الهمزة"],
    "رؤيه": ["رؤية", "تاء مربوطة في آخر الكلمة"],
    "إسم": ["اسم", "همزة وصل في «اسم»"],
    "إبن": ["ابن", "همزة وصل في «ابن»"],
    "إبنه": ["ابنه", "همزة وصل في «ابن»"],
    "إبنة": ["ابنة", "همزة وصل في «ابن»"],
    "إجتماع": ["اجتماع", "همزة وصل في المصدر"],
    "إجتماعي": ["اجتماعي", "همزة وصل في المصدر"],
    "إستخدام": ["استخدام", "همزة وصل في المصدر"],
    "إستمرار": ["استمرار", "همزة وصل في المصدر"],
    "إنتظار": ["انتظار", "همزة وصل في المصدر"],
    "إحترام": ["احترام", "همزة وصل في المصدر"],
    "إختيار": ["اختيار", "همزة وصل في المصدر"],
    "إعتذار": ["اعتذار", "همزة وصل في المصدر"],
    "إستقبال": ["استقبال", "همزة وصل في المصدر"],
    "إستعداد": ["استعداد", "همزة وصل في المصدر"],
    "إنتباه": ["انتباه", "همزة وصل في المصدر"],
    "أشياء": ["أشياء", ""],
    "مدرسه": ["مدرسة", "تاء مربوطة لا هاء"],
    "الحياه": ["الحياة", "تاء مربوطة لا هاء"],
    "حياه": ["حياة", "تاء مربوطة لا هاء"],
    "اخطاء": ["أخطاء", "همزة قطع"],
    "هذة": ["هذه", "اسم إشارة بالهاء"],
    "ذالك": ["ذلك", "لام واحدة"],
    "النبى": ["النبي", "ياء في آخر الكلمة"],
    "انا": ["أنا", "همزة قطع"],
    "اكثر": ["أكثر", "همزة قطع"],
    "اهم": ["أهم", "همزة قطع"],
    "اخر": ["آخر", "ألف ممدودة"],
    "الاخر": ["الآخر", "ألف ممدودة"],
    "مسأله": ["مسألة", "تاء مربوطة"],
    "مسؤل": ["مسؤول", "واو بعد الهمزة"],
    "إستطاع": ["استطاع", "همزة وصل"],
    "إستمر": ["استمر", "همزة وصل"],
    "إنشغال": ["انشغال", "همزة وصل"],
    "إجازه": ["إجازة", "تاء مربوطة"],
    "حياه": ["حياة", "تاء مربوطة لا هاء"],
    "صلاه": ["صلاة", "تاء مربوطة لا هاء"],
    "زكاه": ["زكاة", "تاء مربوطة لا هاء"],
    "فكره": ["فكرة", "تاء مربوطة لا هاء"],
    "لحظه": ["لحظة", "تاء مربوطة لا هاء"],
    "سببب": ["سبب", "تكرار حرف"],
    "اللذي": ["الذي", "لام زائدة"],
    "اللذين": ["الذين", "لام زائدة"],
    "إنه": ["إنه", ""],
    "إنشاء": ["إنشاء", ""]
  };

  var WESTERN = { "٠": "0", "١": "1", "٢": "2", "٣": "3", "٤": "4", "٥": "5", "٦": "6", "٧": "7", "٨": "8", "٩": "9" };

  function push(list, start, end, original, suggestion, rule, why) {
    list.push({ start: start, end: end, original: original, suggestion: suggestion, rule: rule, why: why });
  }

  function check(text) {
    var issues = [];

    // 1) القاموس (كلمة أو عبارة)
    Object.keys(DICT).forEach(function (bad) {
      var fix = DICT[bad][0], why = DICT[bad][1];
      if (!fix || fix === bad) return;
      var B = "[\\s«»\\u0022'،؛:؟!.()\\[\\]]";
      var re = new RegExp("(^|" + B + ")(" + bad.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + ")(?=$|" + B + ")", "g");
      var m;
      while ((m = re.exec(text)) !== null) {
        var s = m.index + m[1].length;
        push(issues, s, s + bad.length, bad, fix, "قاموس", why);
      }
    });

    // 2) التنوين قبل الألف: اً -> ًا
    var reTan = /([\u0621-\u064A])اً/g, mt;
    while ((mt = reTan.exec(text)) !== null) {
      push(issues, mt.index, mt.index + mt[0].length, mt[0], mt[1] + "ًا", "تنوين", "التنوين يوضع على الحرف قبل ألف التنوين");
    }

    // 3) مسافة قبل علامات الترقيم
    var reBefore = /[ \t]+([،؛:؟!.,])/g, mb;
    while ((mb = reBefore.exec(text)) !== null) {
      push(issues, mb.index, mb.index + mb[0].length, mb[0], mb[1], "ترقيم", "لا مسافة قبل علامة الترقيم");
    }

    // 4) مسافة بعد علامات الترقيم
    var reAfter = /([،؛:؟!])(?=[^\s،؛:؟!.\n«»])/g, ma;
    while ((ma = reAfter.exec(text)) !== null) {
      push(issues, ma.index, ma.index + 1, ma[0], ma[0] + " ", "ترقيم", "مسافة بعد علامة الترقيم");
    }

    // 5) نقطة بعد ؟ أو !
    var reDot = /([؟!])\./g, md;
    while ((md = reDot.exec(text)) !== null) {
      push(issues, md.index, md.index + 2, md[0], md[1], "ترقيم", "لا نقطة بعد علامة التعجب أو الاستفهام");
    }

    // 6) الأقواس المزدوجة " " -> « »
    var reQ = /"([^"\n]{1,200})"/g, mq;
    while ((mq = reQ.exec(text)) !== null) {
      push(issues, mq.index, mq.index + mq[0].length, mq[0], "«" + mq[1] + "»", "علامات تنصيص", "استخدام «» بدل علامات التنصيص الإنجليزية");
    }

    // 7) الأرقام العربية-الهندية -> غربية
    var reNum = /[٠-٩]+/g, mn;
    while ((mn = reNum.exec(text)) !== null) {
      var conv = mn[0].replace(/[٠-٩]/g, function (d) { return WESTERN[d]; });
      push(issues, mn.index, mn.index + mn[0].length, mn[0], conv, "أرقام", "أرقام غربية بدل العربية-الهندية");
    }

    // 8) تكرار الكلمات
    var reRep = /(^|[\s،؛:.!؟])([\u0621-\u064A]{2,})\s+\2(?=$|[\s،؛:.!؟])/g, mr;
    while ((mr = reRep.exec(text)) !== null) {
      var rs0 = mr.index + mr[1].length;
      push(issues, rs0, rs0 + mr[2].length + 1 + mr[2].length, mr[2] + " " + mr[2], mr[2], "تكرار", "كلمة مكرّرة");
    }

    // 9) واو ملزوقة بمسافة: "و الكلمة" -> "والكلمة"
    var reWaw = /(^|[\s،؛:.!؟])و\s+([\u0621-\u064A])/g, mw;
    while ((mw = reWaw.exec(text)) !== null) {
      var st = mw.index + mw[1].length;
      push(issues, st, st + 3, mw[0].substring(mw[1].length), mw[1] + "و" + mw[2], "واو العطف", "واو العطف تُلصق بالكلمة التي بعدها");
    }

    // 10) همزة على ياء في نهاية الكلمة (شئ/شيئ) لم تُغطَّ بالقاموس
    var reHamza = /([\u0621-\u064A])ئ(?=$|[\s،؛:.!؟])/g, mh;
    while ((mh = reHamza.exec(text)) !== null) {
      push(issues, mh.index, mh.index + 2, mh[0], mh[1] + "ء", "همزة", "الهمزة المتطرفة على السطر بعد ساكن");
    }

    // 11) ألف زائدة بعد همزة مكسورة في أول الكلمة (إست، إجت) — عام
    var reHamza2 = /(^|\s)إ(?=(ست|جت|حتر|ختيا|نتظا|عتذا|ستقبا|ستعدا|نتبا))/g, mh2;
    while ((mh2 = reHamza2.exec(text)) !== null) {
      var s2 = mh2.index + mh2[1].length;
      push(issues, s2, s2 + 1, "إ", "ا", "همزة", "همزة وصل في أول المصدر");
    }

    // de-duplicate overlapping
    issues.sort(function (a, b) { return a.start - b.start || b.end - a.end; });
    var clean = [], lastEnd = -1;
    issues.forEach(function (it) {
      if (it.start >= lastEnd) { clean.push(it); lastEnd = it.end; }
    });
    return clean;
  }

  function applyAll(text) {
    var t = text;
    for (var i = 0; i < 4; i++) {
      var iss = check(t);
      if (!iss.length) break;
      var nt = apply(t, iss);
      if (nt === t) break;
      t = nt;
    }
    return t;
  }

  function apply(text, issues) {
    var out = text;
    issues.slice().sort(function (a, b) { return b.start - a.start; }).forEach(function (it) {
      out = out.slice(0, it.start) + it.suggestion + out.slice(it.end);
    });
    return out;
  }

  var el = {
    panel: document.getElementById("proof"),
    input: document.getElementById("proofIn"),
    list: document.getElementById("proofList"),
    stat: document.getElementById("proofStat"),
    out: document.getElementById("proofOut")
  };
  if (!el.panel) return;
  var current = [], text = "";

  function esc(s) {
    return String(s).replace(/[&<>"]/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c];
    });
  }

  function render() {
    el.list.innerHTML = "";
    if (!current.length) {
      el.stat.textContent = "مفيش أخطاء ظاهرة في النص.";
      el.out.value = "";
      return;
    }
    el.stat.textContent = current.length + " ملاحظة";
    current.forEach(function (it, i) {
      var row = document.createElement("div");
      row.className = "prow";
      row.innerHTML =
        '<div class="pfix"><span class="bad">' + esc(it.original) + "</span>" +
        '<span class="arrow">←</span><span class="good">' + esc(it.suggestion) + "</span></div>" +
        '<div class="pwhy"><b>' + esc(it.rule) + "</b> — " + esc(it.why) + "</div>";
      var b = document.createElement("button");
      b.className = "papply";
      b.textContent = "طبّق";
      b.addEventListener("click", function () {
        var t = apply(el.input.value, [it]);
        el.input.value = t;
        run();
      });
      row.appendChild(b);
      el.list.appendChild(row);
    });
    el.out.value = applyAll(el.input.value);
  }

  function run() {
    text = el.input.value;
    current = text.trim() ? check(text) : [];
    render();
  }

  document.getElementById("proofRun").addEventListener("click", run);
  document.getElementById("proofAll").addEventListener("click", function () {
    if (!current.length) return;
    el.input.value = applyAll(el.input.value);
    run();
  });
  document.getElementById("proofClose").addEventListener("click", function () {
    el.panel.hidden = true;
  });
  document.getElementById("proofDl").addEventListener("click", function () {
    var blob = new Blob([el.out.value || el.input.value], { type: "text/plain;charset=utf-8" });
    var a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "نص-مدقق.txt";
    a.click();
  });

  function toast(msg) {
    var t = document.getElementById("proofToast");
    if (!t) return;
    t.textContent = msg; t.hidden = false;
    clearTimeout(toast._t);
    toast._t = setTimeout(function () { t.hidden = true; }, 2600);
  }

  document.getElementById("proofShare").addEventListener("click", function () {
    var body = el.out.value || el.input.value;
    if (!body.trim()) { toast("اكتب نص الأول"); return; }
    if (navigator.share) {
      navigator.share({ title: "تحرير نص", text: body }).catch(function () {
        if (navigator.clipboard) navigator.clipboard.writeText(body).then(function () {
          toast("اتنسخ — افتح شات المساعد عبقرينو والصقه");
        }).catch(function () { toast("مش قادر أشارك أو أنسخ"); });
      });
      return;
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(body).then(function () {
        toast("اتنسخ — افتح شات المساعد عبقرينو والصقه");
      }).catch(function () { toast("النسخ مش مسموح في المتصفح ده"); });
    } else {
      toast("متصفحك مش بيدعم المشاركة ولا النسخ");
    }
  });

  window.MoroProof = { open: function () { el.panel.hidden = false; el.input.focus(); } };
})();
