(function () {
  "use strict";
  var cfg = window.MORO_SB;
  var view = document.getElementById("view-books");
  if (!cfg || !cfg.url || !cfg.key || !view) return;

  var MAX = 25 * 1024 * 1024;
  var books = [];
  var LETTERS = ["أ","ب","ت","ث","ج","ح","خ","د","ذ","ر","ز","س","ش","ص","ض","ط","ظ","ع","غ","ف","ق","ك","ل","م","ن","ه","و","ي"];
  var activeLetter = "";

  function norm(s) {
    return String(s || "")
      .replace(/[\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g, "")
      .replace(/[إأآا]/g, "أ")
      .replace(/ى/g, "ي")
      .replace(/ة/g, "ه")
      .replace(/\s+/g, " ")
      .trim();
  }
  function firstLetter(title) {
    var t = norm(title);
    if (t.indexOf("ال") === 0 && t.length > 3 && t.charAt(2) !== " ") t = t.slice(2);
    t = t.replace(/^\s+/, "");
    var c = t.charAt(0);
    if (c === "أ") return "أ";
    return LETTERS.indexOf(c) >= 0 ? c : "";
  }
  function matchesQuery(book, q) {
    if (!q) return true;
    var nq = norm(q);
    var title = norm(book.title);
    var words = title.split(" ");
    for (var i = 0; i < words.length; i++) {
      var w = words[i];
      if (w.indexOf("ال") === 0 && w.length > 3) w = w.slice(2);
      if (w.indexOf(nq) === 0) return true;
    }
    return title.indexOf(nq) === 0 || norm(book.author).indexOf(nq) >= 0;
  }

  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c];
    });
  }
  function mb(n) {
    n = Number(n) || 0;
    if (n < 1024) return n + " بايت";
    if (n < 1048576) return Math.round(n / 1024) + " كيلو";
    return (n / 1048576).toFixed(1) + " ميجا";
  }
  function toast(el, msg) {
    var t = document.getElementById(el);
    if (!t) return;
    t.textContent = msg; t.hidden = false;
    clearTimeout(toast["_" + el]);
    toast["_" + el] = setTimeout(function () { t.hidden = true; }, 4200);
  }
  function keyHdr() { return { "apikey": cfg.key, "Content-Type": "application/json" }; }
  function authHdr() {
    var tok = window.MoroAuth && window.MoroAuth.token();
    return { "apikey": cfg.key, "Authorization": "Bearer " + (tok || cfg.key), "Content-Type": "application/json" };
  }
  function signedIn() { return !!(window.MoroAuth && window.MoroAuth.token()); }

  function cover(title) {
    var t = (title || "?").trim();
    var letter = t.charAt(0);
    var h = 0;
    for (var i = 0; i < t.length; i++) h = (h * 31 + t.charCodeAt(i)) % 360;
    return '<div class="bk-cover" style="background:linear-gradient(150deg,hsl(' + h + ',38%,22%),hsl(' + ((h + 40) % 360) + ',45%,12%))">' +
      '<span>' + esc(letter) + '</span></div>';
  }

  function download(path) {
    return fetch(cfg.url + "/storage/v1/object/sign/moro_books/" + encodeURI(path), {
      method: "POST", headers: keyHdr(), body: JSON.stringify({ expiresIn: 3600 })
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

  function renderLetters() {
    var box = document.getElementById("bkLetters");
    if (!box) return;
    var counts = {};
    books.forEach(function (b) {
      var L = firstLetter(b.title);
      if (L) counts[L] = (counts[L] || 0) + 1;
    });
    box.innerHTML = "";
    var all = document.createElement("button");
    all.className = "lb" + (activeLetter === "" ? " on" : "");
    all.type = "button";
    all.textContent = "الكل";
    all.addEventListener("click", function () { activeLetter = ""; renderLetters(); render(); });
    box.appendChild(all);
    LETTERS.forEach(function (L) {
      var n = counts[L] || 0;
      var btn = document.createElement("button");
      btn.className = "lb" + (activeLetter === L ? " on" : "") + (n ? "" : " empty");
      btn.type = "button";
      btn.textContent = L;
      btn.setAttribute("aria-label", L + " — " + n + " كتاب");
      btn.addEventListener("click", function () {
        activeLetter = (activeLetter === L) ? "" : L;
        renderLetters(); render();
      });
      box.appendChild(btn);
    });
  }

  /* ---------- رف الملكية العامة (كتب عالمية حقوقها منتهية) ---------- */
  var pd = null;
  fetch("data/pdbooks.json").then(function (r) { return r.json(); }).then(function (d) {
    pd = d || [];
    if (!books.length) render();
  }).catch(function () {});

  function renderPD() {
    var grid = document.getElementById("bkGrid");
    if (!pd || !pd.length) { grid.innerHTML = '<div class="bk-empty">لسه مفيش كتب منشورة. تقدر تضيف كتابك من الزرار فوق.</div>'; return; }
    document.getElementById("bkCount").textContent = pd.length + " كتاب ملكية عامة";
    grid.innerHTML = pd.map(function (b) {
      return '<div class="bk-card"><div class="bk-body">' +
        '<div class="bk-t">' + esc(b.ar) + '</div>' +
        '<div class="bk-a">' + esc(b.en) + (b.a ? " — " + esc(b.a) : "") + (b.y ? " · " + esc(b.y) : "") + '</div>' +
        '<div class="bk-d">نسخة ملكية عامة على أرشيف.org' + (b.y ? " — أول نشر " + esc(b.y) : "") + '</div>' +
        '<div class="bk-acts"><a class="bk-btn gold" href="' + esc(b.link) + '" target="_blank" rel="noopener">اقرأ على أرشيف</a>' +
        '<button class="bk-btn" type="button" data-pdreq="' + esc(b.ar) + '">اطلب ترجمة</button></div></div></div>';
    }).join("");
    var btns = grid.querySelectorAll("[data-pdreq]");
    for (var i = 0; i < btns.length; i++) {
      btns[i].addEventListener("click", function () {
        var t = this.getAttribute("data-pdreq");
        if (window.MoroRequests) {
          window.MoroRequests.open();
          setTimeout(function () { var f = document.getElementById("rqTitle"); if (f) f.value = t; }, 200);
        }
      });
    }
  }

  function render() {
    var grid = document.getElementById("bkGrid");
    var q = (document.getElementById("bkQ").value || "").trim();
    var list = books.filter(function (b) {
      if (activeLetter && firstLetter(b.title) !== activeLetter) return false;
      return matchesQuery(b, q);
    });
    document.getElementById("bkCount").textContent = list.length ? list.length + " كتاب" : "";
    renderLetters();
    grid.innerHTML = "";
    if (!list.length) {
      if (!books.length && !q && !activeLetter) { renderPD(); return; }
      grid.innerHTML = '<div class="bk-empty">' + (books.length ? "مفيش نتايج للبحث ده." : "لسه مفيش كتب منشورة. تقدر تضيف كتابك من الزرار فوق.") + "</div>";
      return;
    }
    list.forEach(function (b) {
      var el = document.createElement("div");
      el.className = "bk-card";
      el.innerHTML = cover(b.title) +
        '<div class="bk-body"><div class="bk-t">' + esc(b.title) + "</div>" +
        '<div class="bk-a">' + esc(b.author) + "</div>" +
        '<div class="bk-d">' + esc((b.blurb || "").slice(0, 120)) + "</div>" +
        '<div class="bk-acts"><button class="bk-btn gold" type="button">حمّل PDF</button>' +
        '<button class="bk-btn" type="button">تفاصيل</button></div></div>';
      var btns = el.querySelectorAll(".bk-btn");
      btns[0].addEventListener("click", function () {
        btns[0].disabled = true;
        download(b.file_path).then(function (url) {
          btns[0].disabled = false;
          window.open(url, "_blank", "noopener");
        }).catch(function () {
          btns[0].disabled = false;
          alert("مش قادر أفتح الملف دلوقتي — جرّب تاني.");
        });
      });
      btns[1].addEventListener("click", function () { openDetail(b); });
      grid.appendChild(el);
    });
  }

  function openDetail(b) {
    var p = document.getElementById("bkDetail");
    document.getElementById("bkDetailBody").innerHTML =
      cover(b.title) +
      '<div class="bk-dbody"><div class="bk-dt">' + esc(b.title) + "</div>" +
      '<div class="bk-da">' + esc(b.author) + "</div>" +
      '<p class="bk-dd">' + esc(b.blurb || "مفيش نبذة.") + "</p>" +
      (b.file_size ? '<div class="bk-df">PDF · ' + mb(b.file_size) + "</div>" : "") +
      '<div class="bk-acts"><button class="bk-btn gold" id="bkDetailDl" type="button">حمّل PDF</button>' +
      '<button class="bk-btn" id="bkDetailSvc" type="button">اطلب خدمة على الكتاب</button></div></div>';
    p.hidden = false;
    document.getElementById("bkDetailDl").addEventListener("click", function () {
      download(b.file_path).then(function (u) { window.open(u, "_blank", "noopener"); })
        .catch(function () { alert("مش قادر أفتح الملف دلوقتي."); });
    });
    document.getElementById("bkDetailSvc").addEventListener("click", function () {
      p.hidden = true;
      openService(b.title, b.author);
    });
  }

  function openService(bookTitle, bookAuthor) {
    var p = document.getElementById("bkService");
    document.getElementById("bsBook").value = bookTitle || "";
    document.getElementById("bsAuthor").value = bookAuthor || "";
    p.hidden = false;
  }

  function load() {
    fetch(cfg.url + "/rest/v1/rpc/moro_books_public", { method: "POST", headers: keyHdr(), body: "{}" })
      .then(function (r) { if (!r.ok) throw new Error("http " + r.status); return r.json(); })
      .then(function (rows) { books = rows || []; render(); })
      .catch(function () { books = []; render(); });
  }

  /* ---------- add book ---------- */
  function uploadPdf(file, token) {
    return new Promise(function (resolve, reject) {
      var path = token + "/" + Date.now().toString(36) + "-" + String(file.name || "book.pdf").replace(/[^\w.\-]+/g, "_").slice(-70);
      var xhr = new XMLHttpRequest();
      xhr.open("POST", cfg.url + "/storage/v1/object/moro_books/" + encodeURI(path));
      xhr.setRequestHeader("apikey", cfg.key);
      xhr.setRequestHeader("Authorization", "Bearer " + (window.MoroAuth.token() || cfg.key));
      xhr.setRequestHeader("x-upsert", "false");
      xhr.setRequestHeader("Content-Type", "application/pdf");
      xhr.upload.onprogress = function (e) {
        if (e.lengthComputable) {
          var pct = Math.round((e.loaded / e.total) * 100);
          document.getElementById("bkProg").style.width = pct + "%";
          document.getElementById("bkProgTxt").textContent = "بيرفع الملف… " + pct + "%";
        }
      };
      xhr.onload = function () {
        if (xhr.status >= 200 && xhr.status < 300) resolve(path);
        else reject(new Error("upload " + xhr.status));
      };
      xhr.onerror = function () { reject(new Error("upload network")); };
      xhr.send(file);
    });
  }

  function submitBook() {
    if (!signedIn()) { toast("bkToast", "لازم تدخل بحسابك الأول (من زرار «حسابي»)"); return; }
    var title = (document.getElementById("bkTitle").value || "").trim();
    var author = (document.getElementById("bkAuthor").value || "").trim();
    var blurb = (document.getElementById("bkBlurb").value || "").trim();
    var fileEl = document.getElementById("bkFile");
    var file = fileEl && fileEl.files && fileEl.files[0];
    if (!title) { toast("bkToast", "اكتب اسم الكتاب"); return; }
    if (!author) { toast("bkToast", "اكتب اسم المؤلف"); return; }
    if (!file) { toast("bkToast", "اختار ملف PDF"); return; }
    if (file.size > MAX) { toast("bkToast", "الملف أكبر من ٢٥ ميجا"); return; }
    if (!/\.pdf$/i.test(file.name) && file.type !== "application/pdf") { toast("bkToast", "الملف لازم يكون PDF"); return; }

    var btn = document.getElementById("bkSend");
    btn.disabled = true;
    document.getElementById("bkProgWrap").hidden = false;
    var user = window.MoroAuth.user();
    var token = window.MoroAuth.token();

    uploadPdf(file, user.id).then(function (path) {
      return fetch(cfg.url + "/rest/v1/moro_books", {
        method: "POST",
        headers: Object.assign({ "Prefer": "return=minimal" }, authHdr()),
        body: JSON.stringify({
          user_id: user.id, client_token: token, title: title, author: author, blurb: blurb,
          file_path: path, file_name: file.name, file_size: file.size, status: "pending"
        })
      });
    }).then(function (r) {
      btn.disabled = false;
      document.getElementById("bkProgWrap").hidden = true;
      if (!r.ok && r.status !== 201 && r.status !== 204) throw new Error("insert " + r.status);
      toast("bkToast", "وصل كتابك — هيظهر في المكتبة بعد المراجعة");
      ["bkTitle", "bkAuthor", "bkBlurb"].forEach(function (id) { document.getElementById(id).value = ""; });
      document.getElementById("bkFile").value = "";
      document.getElementById("bkFileTxt").textContent = "مفيش ملف مختار";
      loadMine();
    }).catch(function () {
      btn.disabled = false;
      document.getElementById("bkProgWrap").hidden = true;
      toast("bkToast", "الرفع فشل — جرّب تاني");
    });
  }

  /* ---------- service request ---------- */
  function submitService() {
    var svc = document.getElementById("bsType").value;
    var bookTitle = (document.getElementById("bsBook").value || "").trim();
    var author = (document.getElementById("bsAuthor").value || "").trim();
    var contact = (document.getElementById("bsContact").value || "").trim();
    if (!bookTitle) { toast("bsToast", "اكتب اسم الكتاب"); return; }
    if (!contact) { toast("bsToast", "اكتب طريقة تواصل معاك"); return; }
    var btn = document.getElementById("bsSend");
    btn.disabled = true;
    fetch(cfg.url + "/rest/v1/moro_requests", {
      method: "POST",
      headers: Object.assign({ "Prefer": "return=minimal" }, keyHdr()),
      body: JSON.stringify({
        client_token: (window.MoroAuth && window.MoroAuth.user() ? window.MoroAuth.user().id : "guest-" + Date.now()),
        type: "service",
        title: "خدمة " + svc + ": " + bookTitle,
        author: author || null,
        payload: { service: svc, book: bookTitle, author: author, contact: contact, email: (window.MoroAuth && window.MoroAuth.email()) || null }
      })
    }).then(function (r) {
      btn.disabled = false;
      if (!r.ok && r.status !== 201 && r.status !== 204) throw new Error("http " + r.status);
      toast("bsToast", "وصل طلبك — هنراجعه ونتواصل معاك");
      document.getElementById("bsContact").value = "";
    }).catch(function () {
      btn.disabled = false;
      toast("bsToast", "الإرسال فشل — جرّب تاني");
    });
  }

  /* ---------- my books ---------- */
  var ST = { pending: "قيد المراجعة", approved: "منشور", rejected: "مرفوض" };
  function loadMine() {
    var box = document.getElementById("bkMine");
    if (!signedIn()) { box.innerHTML = '<div class="bk-empty">سجّل دخول عشان تشوف كتبك.</div>'; return; }
    fetch(cfg.url + "/rest/v1/rpc/moro_books_mine", { method: "POST", headers: authHdr(), body: "{}" })
      .then(function (r) { if (!r.ok) throw new Error("http " + r.status); return r.json(); })
      .then(function (rows) {
        if (!rows || !rows.length) { box.innerHTML = '<div class="bk-empty">مفيش كتب مضافة من حسابك.</div>'; return; }
        box.innerHTML = rows.map(function (b) {
          return '<div class="bk-mine"><div><div class="bk-mt">' + esc(b.title) + '</div>' +
            '<div class="bk-ma">' + esc(b.author) + '</div></div>' +
            '<span class="bk-st st-' + esc(b.status) + '">' + esc(ST[b.status] || b.status) + "</span></div>";
        }).join("");
      })
      .catch(function () { box.innerHTML = '<div class="bk-empty">مش قادر أجيب قايمة كتبك دلوقتي.</div>'; });
  }

  /* ---------- wiring ---------- */
  document.getElementById("bkQ").addEventListener("input", render);
  var laMore = document.getElementById("laMore");
  if (laMore) laMore.addEventListener("click", function () {
    var n = document.querySelector('.navitem[data-view="founder"]');
    if (n) n.click();
  });
  document.getElementById("bkAddBtn").addEventListener("click", function () {
    document.getElementById("bkAdd").hidden = false;
    if (signedIn()) {
      document.getElementById("bkAuthNote").hidden = true;
    } else {
      document.getElementById("bkAuthNote").hidden = false;
    }
  });
  document.getElementById("bkAddClose").addEventListener("click", function () { document.getElementById("bkAdd").hidden = true; });
  document.getElementById("bkSend").addEventListener("click", submitBook);
  document.getElementById("bkDetailClose").addEventListener("click", function () { document.getElementById("bkDetail").hidden = true; });
  document.getElementById("bsClose").addEventListener("click", function () { document.getElementById("bkService").hidden = true; });
  document.getElementById("bsSend").addEventListener("click", submitService);
  var bf = document.getElementById("bkFile"), bfb = document.getElementById("bkFileBtn");
  if (bfb && bf) bfb.addEventListener("click", function () { bf.click(); });
  if (bf) bf.addEventListener("change", function () {
    var f = this.files && this.files[0];
    document.getElementById("bkFileTxt").textContent = f ? f.name + " · " + mb(f.size) : "مفيش ملف مختار";
  });

  if (window.MoroAuth) {
    window.MoroAuth.onChange(function (s) {
      document.getElementById("bkAuthNote").hidden = !!s;
      var who = document.getElementById("bkWho");
      if (who) who.textContent = s ? (s.user && s.user.email) : "زائر";
      loadMine();
    });
  }

  window.MoroBooks = {
    load: load,
    openAdd: function () { document.getElementById("bkAddBtn").click(); },
    openService: openService
  };
  load();
})();
