(function () {
  "use strict";
  var cfg = window.MORO_SB;
  var panel = document.getElementById("material");
  if (!cfg || !cfg.url || !cfg.key || !panel) return;

  var KIND = {
    material: { label: "مذكرة", db: "material" },
    book: { label: "كتاب", db: "material" },
    exams: { label: "نماذج امتحانات", db: "exams" }
  };

  function token() {
    var t = null;
    try { t = localStorage.getItem("moro_token"); } catch (e) {}
    if (!t) {
      t = (window.crypto && crypto.randomUUID) ? crypto.randomUUID()
        : "t" + Date.now() + Math.random().toString(16).slice(2);
      try { localStorage.setItem("moro_token", t); } catch (e) {}
    }
    return t;
  }
  function hdr() {
    return { "apikey": cfg.key, "Authorization": "Bearer " + cfg.key, "Content-Type": "application/json" };
  }
  function val(id) { var e = document.getElementById(id); return e ? e.value.trim() : ""; }
  function toast(msg) {
    var t = document.getElementById("mtToast");
    if (!t) return;
    t.textContent = msg; t.hidden = false;
    clearTimeout(toast._t);
    toast._t = setTimeout(function () { t.hidden = true; }, 4200);
  }

  function syncKind() {
    var k = document.getElementById("mtKind").value;
    var exams = k === "exams";
    document.getElementById("mtExams").hidden = !exams;
    document.getElementById("mtNotes").placeholder = exams
      ? "أي ملاحظات على شكل الامتحان أو توزيع الدرجات…"
      : (k === "book" ? "تفاصيل الكتاب: الحجم، الأسلوب، الفئة…" : "تفاصيل المذكرة: المحتوى، الطول، الأسلوب…");
    document.getElementById("mtSubject").placeholder = exams ? "المادة (مثال: رياضيات)" : "المادة أو الموضوع";
  }

  function submit() {
    var k = document.getElementById("mtKind").value;
    var subject = val("mtSubject");
    var level = val("mtLevel");
    var curriculum = val("mtCurriculum");
    var count = val("mtCount");
    var level2 = document.getElementById("mtDiff") ? document.getElementById("mtDiff").value : "";
    var notes = val("mtNotes");

    if (!subject) { toast("اكتب المادة أو الموضوع الأول"); return; }
    if (!level) { toast("اكتب الصف/المرحلة أو الجمهور"); return; }
    if (k === "exams" && !count) { toast("اكتب عدد النماذج المطلوبة"); return; }

    var payload = {
      kind: k, subject: subject, level: level, curriculum: curriculum, notes: notes
    };
    if (k === "exams") { payload.count = count; payload.difficulty = level2; }

    var title = (k === "exams" ? "نماذج امتحانات: " : (k === "book" ? "كتاب: " : "مذكرة: ")) +
      subject + (level ? " — " + level : "");

    var btn = document.getElementById("mtSend");
    btn.disabled = true;
    fetch(cfg.url + "/rest/v1/moro_requests", {
      method: "POST",
      headers: Object.assign({ "Prefer": "return=minimal" }, hdr()),
      body: JSON.stringify({
        client_token: token(),
        type: KIND[k] ? KIND[k].db : "material",
        title: title,
        author: null,
        payload: payload
      })
    }).then(function (r) {
      btn.disabled = false;
      if (!r.ok && r.status !== 201 && r.status !== 204) throw new Error("http " + r.status);
      toast("وصل الطلب — هتلاقيه في «طلباتي»");
      ["mtSubject", "mtLevel", "mtCurriculum", "mtCount", "mtNotes"].forEach(function (id) {
        var e = document.getElementById(id); if (e) e.value = "";
      });
    }).catch(function () {
      btn.disabled = false;
      toast("الإرسال فشل — جرّب تاني");
    });
  }

  document.getElementById("mtSend").addEventListener("click", submit);
  document.getElementById("mtClose").addEventListener("click", function () { panel.hidden = true; });
  document.getElementById("mtKind").addEventListener("change", syncKind);
  syncKind();

  var mb = document.getElementById("matBtn");
  if (mb) mb.addEventListener("click", function () { window.MoroMaterial.open(); });

  window.MoroMaterial = {
    open: function (kind) {
      panel.hidden = false;
      if (kind) {
        var sel = document.getElementById("mtKind");
        sel.value = kind;
        syncKind();
      }
    }
  };
})();
