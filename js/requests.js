(function () {
  "use strict";
  var cfg = window.MORO_SB;
  var panel = document.getElementById("requests");
  if (!cfg || !cfg.url || !cfg.key || !panel) return;

  var MAX = 20 * 1024 * 1024; // 20 MB
  var STATUS = { "new": "وصل — مستني", "working": "بيتنفذ", "done": "جاهز", "rejected": "مرفوض" };
  var TYPE = { "edit": "تحرير نص", "proof": "تدقيق ملف", "cover": "غلاف كتاب", "translate": "ترجمة", "format": "تنسيق", "material": "مذكرة / كتاب", "exams": "نماذج امتحانات", "story": "حكاية لطفل", "draw": "رسمة أو رسومات" };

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
  function hdr(json) {
    var t = (window.MoroAuth && window.MoroAuth.token()) || cfg.key;
    var h = { "apikey": cfg.key, "Authorization": "Bearer " + t };
    if (json !== false) h["Content-Type"] = "application/json";
    return h;
  }
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c];
    });
  }
  function toast(msg) {
    var t = document.getElementById("reqToast");
    if (!t) return;
    t.textContent = msg; t.hidden = false;
    clearTimeout(toast._t);
    toast._t = setTimeout(function () { t.hidden = true; }, 4200);
  }
  function val(id) { var e = document.getElementById(id); return e ? e.value.trim() : ""; }
  function mb(n) {
    n = Number(n) || 0;
    if (n < 1024) return n + " بايت";
    if (n < 1048576) return Math.round(n / 1024) + " كيلو";
    return (n / 1048576).toFixed(1) + " ميجا";
  }

  function progress(show, pct, txt) {
    var w = document.getElementById("rqProgWrap");
    var b = document.getElementById("rqProg");
    var t = document.getElementById("rqProgTxt");
    if (!w || !b || !t) return;
    w.hidden = !show; t.hidden = !show;
    if (pct != null) b.style.width = Math.max(0, Math.min(100, pct)) + "%";
    if (txt != null) t.textContent = txt;
  }

  function safeName(name) {
    return String(name || "file").replace(/[^\w\u0600-\u06FF.\-]+/g, "_").slice(-80);
  }

  function upload(file) {
    return new Promise(function (resolve, reject) {
      var path = token() + "/" + Date.now().toString(36) + "-" + safeName(file.name);
      var xhr = new XMLHttpRequest();
      xhr.open("POST", cfg.url + "/storage/v1/object/moro_files/" + encodeURI(path));
      xhr.setRequestHeader("apikey", cfg.key);
      xhr.setRequestHeader("Authorization", "Bearer " + ((window.MoroAuth && window.MoroAuth.token()) || cfg.key));
      xhr.setRequestHeader("x-upsert", "false");
      xhr.setRequestHeader("Content-Type", file.type || "application/octet-stream");
      xhr.upload.onprogress = function (e) {
        if (e.lengthComputable) {
          var pct = Math.round((e.loaded / e.total) * 100);
          progress(true, pct, "بيرفع الملف… " + pct + "%");
        }
      };
      xhr.onload = function () {
        if (xhr.status >= 200 && xhr.status < 300) resolve(path);
        else reject(new Error("upload " + xhr.status + " " + xhr.responseText.slice(0, 120)));
      };
      xhr.onerror = function () { reject(new Error("upload network")); };
      xhr.send(file);
    });
  }

  function uploadTo(folder, file) {
    return new Promise(function (resolve, reject) {
      var path = folder + "/" + token() + "/" + Date.now().toString(36) + "-" + safeName(file.name);
      var xhr = new XMLHttpRequest();
      xhr.open("POST", cfg.url + "/storage/v1/object/moro_files/" + encodeURI(path));
      xhr.setRequestHeader("apikey", cfg.key);
      xhr.setRequestHeader("Authorization", "Bearer " + ((window.MoroAuth && window.MoroAuth.token()) || cfg.key));
      xhr.setRequestHeader("x-upsert", "false");
      xhr.setRequestHeader("Content-Type", file.type || "application/octet-stream");
      xhr.onload = function () {
        if (xhr.status >= 200 && xhr.status < 300) resolve(path);
        else reject(new Error("upload " + xhr.status));
      };
      xhr.onerror = function () { reject(new Error("upload network")); };
      xhr.send(file);
    });
  }

  function signUrl(path) {
    return fetch(cfg.url + "/storage/v1/object/sign/moro_files/" + encodeURI(path), {
      method: "POST", headers: hdr(), body: JSON.stringify({ expiresIn: 3600 })
    }).then(function (r) {
      if (!r.ok) throw new Error("sign " + r.status);
      return r.json();
    }).then(function (j) {
      var u = j.signedURL || j.signedUrl;
      if (!u) throw new Error("no url");
      if (u.indexOf("http") === 0) return u;
      if (u.indexOf("/storage/v1/") === 0) return cfg.url + u;
      return cfg.url + "/storage/v1" + (u.charAt(0) === "/" ? u : "/" + u);
    });
  }

  function dlButton(label, path) {
    var b = document.createElement("button");
    b.className = "rq-dl";
    b.type = "button";
    b.textContent = label;
    b.addEventListener("click", function () {
      b.disabled = true;
      var old = b.textContent;
      b.textContent = "بجهّز اللينك…";
      signUrl(path).then(function (url) {
        b.disabled = false; b.textContent = old;
        window.open(url, "_blank", "noopener");
      }).catch(function () {
        b.disabled = false; b.textContent = old;
        toast("مش قادر أفتح الملف دلوقتي — جرّب تحديث الصفحة");
      });
    });
    return b;
  }

  function renderList(rows) {
    var box = document.getElementById("reqList");
    box.innerHTML = "";
    if (!rows || !rows.length) {
      box.innerHTML = '<div class="rq-empty">مفيش طلبات لسه.</div>';
      return;
    }
    rows.forEach(function (r) {
      var el = document.createElement("div");
      el.className = "rq";
      var title = r.title || (r.type === "cover" ? "طلب غلاف" : (r.type === "proof" ? "طلب تدقيق" : "طلب تحرير"));
      var head = '<div class="rq-head"><span class="rq-title">' + esc(title) +
        '</span><span class="rq-st st-' + esc(r.status) + '">' + esc(STATUS[r.status] || r.status) + "</span></div>";
      var body = '<div class="rq-meta">' + esc(TYPE[r.type] || r.type) +
        " · " + new Date(r.created_at).toLocaleString("ar-EG") + "</div>";
      if (r.word_count) {
        body += '<div class="rq-meta">كلمات: ' + r.word_count +
          (r.free_words != null ? " · مجانًا: " + r.free_words + " · مدفوع: " + r.paid_words + " (" + r.price_egp + " جنيه)" : "") + "</div>";
      }
      if (r.share_proof_path) body += '<div class="rq-meta">تم استلام سكرين شوت المشاركة ✓</div>';
      if (r.deadline) body += '<div class="rq-meta">الموعد النهائي: ' + esc(r.deadline) + "</div>";
      if (r.file_name) {
        body += '<div class="rq-file">📄 ' + esc(r.file_name) + (r.file_size ? " · " + mb(r.file_size) : "") + "</div>";
      }
      var res = "";
      if (r.result && (r.result.text || r.result.note)) {
        res += '<div class="rq-res">';
        if (r.result.note) res += "<p>" + esc(r.result.note) + "</p>";
        if (r.result.text) res += '<pre class="rq-text">' + esc(r.result.text) + "</pre>";
        res += "</div>";
      }
      el.innerHTML = head + body + res;
      if (r.word_count || r.result || r.result_path) {
        var c = document.createElement("div");
        c.className = "rq-contact";
        c.innerHTML = '<div class="rq-contact-t">للاستمرار في التدقيق بعد الجزء المجاني، كلّمنا على:</div>' +
          '<a class="rq-phone" href="tel:+201141434016" dir="ltr">01141434016</a>' +
          '<a class="rq-wa" href="https://wa.me/201141434016" target="_blank" rel="noopener">افتح واتساب</a>';
        el.appendChild(c);
      }
      if (r.result_path || r.errors_path) {
        var row = document.createElement("div");
        row.className = "rq-dls";
        if (r.result_path) row.appendChild(dlButton("نزّل الملف المدقق", r.result_path));
        if (r.errors_path) row.appendChild(dlButton("قايمة الأخطاء", r.errors_path));
        el.appendChild(row);
      }
      box.appendChild(el);
    });
  }

  function load() {
    fetch(cfg.url + "/rest/v1/rpc/moro_my_requests", {
      method: "POST", headers: hdr(), body: JSON.stringify({ p_token: token() })
    }).then(function (r) {
      if (!r.ok) throw new Error("http " + r.status);
      return r.json();
    }).then(renderList).catch(function () {
      renderList([]);
      toast("مش قادر أجيب طلباتك دلوقتي");
    });
  }

  function afterSend(msg) {
    toast(msg);
    var f = document.getElementById("rqFile");
    if (f) f.value = "";
    var sh = document.getElementById("rqShare");
    if (sh) sh.value = "";
    var sht = document.getElementById("rqShareTxt");
    if (sht) sht.textContent = "مفيش صورة مختارة";
    fileLabel(null);
    document.getElementById("rqText").value = "";
    progress(false, 0, "");
    load();
  }

  function words(t) { return (String(t || "").match(/\S+/g) || []).length; }
  function sample(n) {
    var f = Math.min(10000, Math.floor(n * 0.25));
    var paid = Math.max(0, n - f);
    return { free: f, paid: paid, price: Math.ceil(paid / 1000) * 30 };
  }
  function calc() {
    var box = document.getElementById("rqCalc");
    if (!box) return;
    var n = words(val("rqText"));
    if (!n) { box.hidden = true; box.textContent = ""; return; }
    var s = sample(n);
    box.hidden = false;
    box.textContent = "الكلمات: " + n + " · مجانًا: " + s.free +
      " · مدفوع: " + s.paid + " كلمة = " + s.price + " جنيه (٣٠ جنيه لكل ١٠٠٠ كلمة)";
  }

  function submit() {
    if (!(window.MoroAuth && window.MoroAuth.token())) {
      if (window.MoroAccount) window.MoroAccount.open();
      toast("سجّل دخول أو اعمل حساب الأول — الطلب لازم يكون مربوط بحسابك");
      return;
    }
    var type = document.getElementById("rqType").value;
    var title = val("rqTitle");
    var author = val("rqAuthor");
    var text = val("rqText");
    var link = val("rqLink"), deadline = val("rqDeadline");
    var fileEl = document.getElementById("rqFile");
    var file = fileEl && fileEl.files && fileEl.files[0];
    var shareEl = document.getElementById("rqShare");
    var shareFile = shareEl && shareEl.files && shareEl.files[0];

    if (file && file.size > MAX) { toast("الملف أكبر من ٢٠ ميجا (" + mb(file.size) + "). قلّل الحجم أو قسّمه."); return; }
    if (!deadline && type !== "story" && type !== "draw") { toast("اكتب الموعد النهائي"); return; }
    if (type === "proof" && !file && !link) { toast("اختار ملف أو حط لينك الكتاب"); return; }
    if (type === "proof" && !shareFile) { toast("ارفع سكرين شوت المشاركة الأول — ده شرط بدء التدقيق المجاني"); return; }
    if (!file && !text && !link) { toast("اكتب النص أو اختار ملف"); return; }

    var btn = document.getElementById("rqSend");
    btn.disabled = true;
    var payload = { text: text };
    if (type === "cover") payload = { details: text, author: author };

    var bookPath = null, sharePath = null, wc = words(text) || null;
    var user = (window.MoroAuth && window.MoroAuth.user()) || {};
    var meta = user.user_metadata || {};

    (file ? upload(file) : Promise.resolve(null))
      .then(function (p) {
        bookPath = p;
        return shareFile ? uploadTo("share", shareFile) : Promise.resolve(null);
      })
      .then(function (sp) {
        sharePath = sp;
        progress(true, 100, "بيحفظ الطلب…");
        return fetch(cfg.url + "/rest/v1/moro_requests", {
          method: "POST",
          headers: Object.assign({ "Prefer": "return=representation" }, hdr()),
          body: JSON.stringify({
            client_token: token(),
            type: type,
            title: title || (file ? file.name : null),
            author: author || null,
            deadline: deadline || null,
            word_count: wc,
            link: link || null,
            share_proof_path: sharePath,
            email: (window.MoroAuth && window.MoroAuth.email()) || null,
            person_name: meta.full_name || null,
            capacity: meta.capacity || null,
            payload: payload,
            file_path: bookPath,
            file_name: file ? file.name : null,
            file_size: file ? file.size : null
          })
        });
      })
      .then(function (r) {
        if (!r.ok) throw new Error("insert " + r.status);
        return r.json().catch(function () { return null; });
      })
      .then(function () {
        btn.disabled = false;
        progress(false, 0, "");
        afterSend("وصل الطلب — هتلاقيه في «طلباتي»" + (sharePath ? " وسكرين شوت المشاركة محفوظ معاه" : ""));
      })
      .catch(function (e) {
        btn.disabled = false;
        progress(false, 0, "");
        toast("الإرسال فشل — جرّب تاني" + (String(e && e.message).indexOf("upload") === 0 ? " (رفع الملف)" : ""));
      });
  }

  document.getElementById("rqText").addEventListener("input", calc);
  document.getElementById("rqSend").addEventListener("click", submit);
  document.getElementById("rqRefresh").addEventListener("click", load);
  document.getElementById("reqClose").addEventListener("click", function () { panel.hidden = true; });
  document.getElementById("rqType").addEventListener("change", function () {
    var v = this.value;
    var ta = document.getElementById("rqText");
    ta.placeholder = v === "cover"
      ? "تفاصيل الغلاف: الألوان، العناصر، الأسلوب…"
      : (v === "proof" ? "ملاحظات على التدقيق (اختياري)…" : "الصق النص اللي عايز تحريره…");
    document.getElementById("rqTitle").placeholder = v === "cover" ? "اسم الكتاب" : "عنوان النص";
  });
  var si = document.getElementById("rqShare");
  var sb = document.getElementById("rqShareBtn");
  var st2 = document.getElementById("rqShareTxt");
  if (sb && si) sb.addEventListener("click", function () { si.click(); });
  if (si) si.addEventListener("change", function () {
    var f = this.files && this.files[0];
    if (st2) st2.textContent = f ? f.name + " · " + mb(f.size) : "مفيش صورة مختارة";
  });
  var fi = document.getElementById("rqFile");
  var fb = document.getElementById("rqFileBtn");
  var ft = document.getElementById("rqFileTxt");
  if (fb && fi) fb.addEventListener("click", function () { fi.click(); });
  function fileLabel(f) {
    if (!ft) return;
    ft.textContent = f ? f.name + " · " + mb(f.size) : "مفيش ملف مختار";
  }
  if (fi) fi.addEventListener("change", function () {
    fileLabel(this.files && this.files[0]);
    var f = this.files && this.files[0];
    if (f && f.size > MAX) {
      progress(true, 0, "الملف أكبر من ٢٠ ميجا (" + mb(f.size) + ") — مش هينفع يترفع");
    } else if (f) {
      progress(true, 0, "جاهز للرفع: " + f.name + " · " + mb(f.size));
    } else {
      progress(false, 0, "");
    }
  });

  window.MoroRequests = {
    open: function (type) {
      panel.hidden = false;
      if (type) {
        var sel = document.getElementById("rqType");
        if (sel && [].some.call(sel.options, function (o) { return o.value === type; })) {
          sel.value = type;
          sel.dispatchEvent(new Event("change"));
        }
      }
      load();
    }
  };
})();
