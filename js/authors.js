/* صفحة الأديب + خانة الدعاية — تعمل مع Supabase (مشروع عبقرينو) */
(function () {
  "use strict";
  var cfg = window.ABQ_SB || window.MORO_SB || {};
  if (!cfg.url || !cfg.key) return;
  var ON = window.ABQ_AUTH_ON !== false;

  function ses() { try { return JSON.parse(localStorage.getItem("moro_session") || "null"); } catch (e) { return null; } }
  function tok() { var s = ses(); return s && s.access_token ? s.access_token : cfg.key; }
  function hdr(json) {
    var h = { "apikey": cfg.key, "Authorization": "Bearer " + tok() };
    if (json !== false) h["Content-Type"] = "application/json";
    return h;
  }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function toast(msg) {
    var t = document.getElementById("acToast") || document.getElementById("auToast");
    if (!t) return;
    t.textContent = msg; t.hidden = false;
    clearTimeout(toast._t);
    toast._t = setTimeout(function () { t.hidden = true; }, 5000);
  }

  function slugFor(name, uid) {
    var base = String(name || "adib").trim().replace(/\s+/g, "-").replace(/[^\u0600-\u06FF\w-]/g, "");
    return (base || "adib") + "-" + String(uid || "").replace(/-/g, "").slice(0, 5);
  }

  function api(path, opts) {
    return fetch(cfg.url + "/rest/v1/" + path, opts).then(function (r) {
      if (!r.ok) throw new Error("http " + r.status);
      return r.status === 204 ? null : r.json().catch(function () { return null; });
    });
  }

  /* ---------- إنشاء صفحة الأديب تلقائيًا بعد التسجيل ---------- */
  function ensure(session) {
    var s = session || ses();
    if (!s || !s.user) return Promise.resolve(null);
    var u = s.user, meta = u.user_metadata || {};
    var name = (meta.full_name || u.email || "أديب").toString().trim();
    return fetch(cfg.url + "/rest/v1/abq_authors?on_conflict=user_id", {
      method: "POST",
      headers: Object.assign({ "Prefer": "resolution=ignore-duplicates,return=representation" }, hdr()),
      body: JSON.stringify([{ user_id: u.id, slug: slugFor(name, u.id), name: name, bio: "", hidden: false }])
    }).then(function (r) {
      if (!r.ok) throw new Error("http " + r.status);
      return r.json().catch(function () { return null; });
    }).then(function (rows) {
      return mine(s).then(function (m) { return (m && m[0]) || (rows && rows[0]) || null; });
    }).catch(function () { return null; });
  }

  function mine(session) {
    var s = session || ses();
    if (!s || !s.user) return Promise.resolve(null);
    return api("abq_authors?user_id=eq." + s.user.id + "&select=*", { headers: hdr(false) }).catch(function () { return null; });
  }

  function bySlug(slug) {
    return api("abq_authors?slug=eq." + encodeURIComponent(slug) + "&select=*", { headers: hdr(false) }).catch(function () { return null; });
  }

  function listPublic() {
    return api("abq_authors?hidden=eq.false&select=slug,name,bio,photo_path,promo_title&order=created_at.desc&limit=60", { headers: hdr(false) }).catch(function () { return null; });
  }

  function save(patch) {
    var s = ses();
    if (!s || !s.user) return Promise.reject(new Error("no session"));
    return fetch(cfg.url + "/rest/v1/abq_authors?user_id=eq." + s.user.id, {
      method: "PATCH",
      headers: Object.assign({ "Prefer": "return=minimal" }, hdr()),
      body: JSON.stringify(patch)
    }).then(function (r) { if (!r.ok) throw new Error("http " + r.status); return true; });
  }

  function upload(file, prefix) {
    var s = ses();
    if (!s || !s.user || !file) return Promise.resolve(null);
    var ext = (file.name.split(".").pop() || "jpg").toLowerCase().replace(/[^a-z0-9]/g, "");
    var path = s.user.id + "/" + prefix + "-" + Date.now() + "." + ext;
    return fetch(cfg.url + "/storage/v1/object/author_media/" + encodeURIComponent(path), {
      method: "POST",
      headers: { "apikey": cfg.key, "Authorization": "Bearer " + s.access_token, "Content-Type": file.type || "application/octet-stream", "x-upsert": "true" },
      body: file
    }).then(function (r) { if (!r.ok) throw new Error("up " + r.status); return path; });
  }

  function pubUrl(path) {
    if (!path) return "";
    return cfg.url + "/storage/v1/object/public/author_media/" + path.split("/").map(encodeURIComponent).join("/");
  }

  /* ---------- لوحة الحساب: نبذة + دعاية + إخفاء ---------- */
  function buildPanel() {
    var host = document.getElementById("acSigned");
    if (!host || document.getElementById("auBox")) return;
    var box = document.createElement("div");
    box.id = "auBox";
    box.style.cssText = "margin-top:14px;border-top:1px solid #e6dfcd;padding-top:12px;text-align:right";
    box.innerHTML =
      '<p style="margin:0 0 8px"><b>صفحتي في قسم الأدباء</b></p>' +
      '<p id="auLinkP" style="margin:0 0 10px;font-size:14px"></p>' +
      '<label class="fld"><span>نبذة عني</span><textarea id="auBio" rows="3" placeholder="اكتب نبذة قصيرة عنك"></textarea></label>' +
      '<label class="fld"><span>صورتي (اختياري)</span><input id="auPhoto" type="file" accept="image/*"></label>' +
      '<p style="margin:12px 0 6px"><b>دعاية وإعلان</b></p>' +
      '<label class="fld"><span>عنوان الدعاية</span><input id="auPTitle" placeholder="مثال: روايتي الجديدة"></label>' +
      '<label class="fld"><span>نبذة عن العمل</span><textarea id="auPText" rows="3" placeholder="سطرين عن الكتاب"></textarea></label>' +
      '<label class="fld"><span>غلاف الكتاب</span><input id="auPImg" type="file" accept="image/*"></label>' +
      '<label class="fld"><span>لينك الشراء أو صفحتك (اختياري)</span><input id="auPLink" placeholder="https://"></label>' +
      '<label style="display:flex;gap:8px;align-items:center;margin:8px 0"><input id="auHidden" type="checkbox"><span>إخفاء صفحتي من قسم الأدباء</span></label>' +
      '<button class="btn gold" id="auSave" type="button">حفظ</button>';
    host.appendChild(box);
    document.getElementById("auSave").addEventListener("click", onSave);
  }

  var current = null;

  function fillPanel(row) {
    current = row;
    var lp = document.getElementById("auLinkP");
    if (lp) {
      if (row) {
        lp.innerHTML = '<a class="btn" href="https://sadiqalkitab.github.io/author.html?u=' + encodeURIComponent(row.slug) + '">افتح صفحتي</a>' +
          (row.hidden ? ' <span style="color:#8a6d1f">(مخفية دلوقتي)</span>' : "");
      } else { lp.textContent = "لسه بتجهز…"; }
    }
    if (!row) return;
    var set = function (id, v) { var e = document.getElementById(id); if (e) e.value = v == null ? "" : v; };
    set("auBio", row.bio); set("auPTitle", row.promo_title); set("auPText", row.promo_text); set("auPLink", row.promo_link);
    var h = document.getElementById("auHidden"); if (h) h.checked = !!row.hidden;
  }

  function onSave() {
    var b = document.getElementById("auSave");
    var patch = {
      bio: (document.getElementById("auBio") || {}).value || null,
      promo_title: (document.getElementById("auPTitle") || {}).value || null,
      promo_text: (document.getElementById("auPText") || {}).value || null,
      promo_link: (document.getElementById("auPLink") || {}).value || null,
      hidden: !!(document.getElementById("auHidden") || {}).checked
    };
    var ph = document.getElementById("auPhoto"), pi = document.getElementById("auPImg");
    b.disabled = true;
    Promise.all([
      ph && ph.files && ph.files[0] ? upload(ph.files[0], "photo") : Promise.resolve(null),
      pi && pi.files && pi.files[0] ? upload(pi.files[0], "cover") : Promise.resolve(null)
    ]).then(function (paths) {
      if (paths[0]) patch.photo_path = paths[0];
      if (paths[1]) patch.promo_image_path = paths[1];
      return save(patch);
    }).then(function () {
      b.disabled = false;
      toast("تم الحفظ — صفحتك اتحدّثت");
      return mine().then(function (m) { fillPanel(m && m[0]); });
    }).catch(function () { b.disabled = false; toast("الحفظ فشل — جرّب تاني"); });
  }

  /* ---------- صفحة الأديب ---------- */
  function renderProfilePage() {
    var host = document.getElementById("auProfile");
    if (!host) return;
    var slug = new URLSearchParams(location.search).get("u") || "";
    if (!slug) { host.innerHTML = "<p>مفيش أديب محدد.</p>"; return; }
    bySlug(slug).then(function (rows) {
      var r = rows && rows[0];
      if (!r || r.hidden) {
        host.innerHTML = '<p class="lead">الصفحة دي مش متاحة دلوقتي.</p>';
        return;
      }
      var photo = pubUrl(r.photo_path);
      var html = '<div class="au-head">' +
        (photo ? '<img class="au-photo" src="' + esc(photo) + '" alt="' + esc(r.name) + '" loading="lazy">' : '') +
        '<div><h1>' + esc(r.name) + '</h1>' + (r.bio ? '<p class="lead">' + esc(r.bio).replace(/\n/g, "<br>") + '</p>' : '') + '</div></div>';
      if (r.promo_title || r.promo_text || r.promo_image_path) {
        html += '<section class="au-promo"><h2>دعاية وإعلان</h2><div class="au-promo-in">' +
          (r.promo_image_path ? '<img src="' + esc(pubUrl(r.promo_image_path)) + '" alt="' + esc(r.promo_title || "غلاف") + '" loading="lazy">' : '') +
          '<div>' + (r.promo_title ? '<h3>' + esc(r.promo_title) + '</h3>' : '') +
          (r.promo_text ? '<p>' + esc(r.promo_text).replace(/\n/g, "<br>") + '</p>' : '') +
          (r.promo_link ? '<a class="btn gold" target="_blank" rel="noopener" href="' + esc(r.promo_link) + '">اعرف أكتر</a>' : '') +
          '</div></div></section>';
      }
      host.innerHTML = html;
      document.title = r.name + " — عبقرينو";
    });
  }

  /* ---------- قائمة الأدباء في authors.html ---------- */
  function renderList() {
    var host = document.getElementById("dynAuthors");
    if (!host) return;
    listPublic().then(function (rows) {
      if (!rows || !rows.length) { host.innerHTML = '<p class="lead">لسه مفيش أدباء سجلوا من الموقع.</p>'; return; }
      host.innerHTML = rows.map(function (r) {
        return '<a class="cat" href="author.html?u=' + encodeURIComponent(r.slug) + '"><b>' + esc(r.name) + '</b><span>' +
          esc(r.promo_title || "صفحة أديب") + '</span></a>';
      }).join("");
    });
  }

  window.ABQAuthors = { ensure: ensure, mine: mine, save: save, refresh: function () { return mine().then(function (m) { fillPanel(m && m[0]); }); } };

  function boot() {
    renderProfilePage();
    renderList();
    if (ON && ses()) {
      ensure().then(function (row) { buildPanel(); fillPanel(row); });
    }
    if (ON && window.MoroAuth && window.MoroAuth.onChange) {
      window.MoroAuth.onChange(function (s) {
        if (s && s.user) ensure(s).then(function (row) { buildPanel(); fillPanel(row); });
      });
    }
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot); else boot();
})();
