/* زرار «تسجيل الدخول» شغال في كل الصفحات: بيحط لوحة الحساب ويحمّل سكربتاتها */
(function () {
  "use strict";
  var MARKUP = "<div id=\"account\" class=\"sheet\" hidden>\n  <div class=\"sheetbox\">\n    <div class=\"sheet-h\"><b>\u062d\u0633\u0627\u0628\u064a</b><button class=\"sheet-x\" id=\"acClose\" type=\"button\">&#10005;</button></div>\n    <div id=\"acForm\">\n      <label class=\"fld\"><span>\u0627\u0644\u0625\u064a\u0645\u064a\u0644</span><input id=\"acUser\" type=\"email\" inputmode=\"email\" autocomplete=\"email\"></label>\n      <label class=\"fld\"><span>\u0627\u0644\u0628\u0627\u0633\u0648\u0631\u062f</span><input id=\"acPass\" type=\"password\" autocomplete=\"current-password\"></label>\n      <label class=\"fld\"><span>\u0627\u0644\u0627\u0633\u0645</span><input id=\"acName\" autocomplete=\"name\"></label>\n      <label class=\"fld\"><span>\u0623\u0646\u062a \u0625\u064a\u0647\u061f</span>\n        <select id=\"acRole\">\n          <option value=\"reader\">\u0642\u0627\u0631\u0626</option>\n          <option value=\"writer\">\u0643\u0627\u062a\u0628</option>\n          <option value=\"author\">\u0645\u0624\u0644\u0641</option>\n          <option value=\"publisher\">\u0646\u0627\u0634\u0631</option>\n        </select></label>\n      <button class=\"sheet-b\" id=\"acIn\" type=\"button\">\u062f\u062e\u0648\u0644</button>\n      <button class=\"sheet-b ghost\" id=\"acUp\" type=\"button\">\u0627\u0639\u0645\u0644 \u062d\u0633\u0627\u0628 \u062c\u062f\u064a\u062f</button>\n    </div>\n    <div id=\"acSigned\" hidden>\n      <p class=\"sheet-note\" id=\"acEmail\"></p>\n      <button class=\"sheet-b ghost\" id=\"acOut\" type=\"button\">\u062e\u0631\u0648\u062c</button>\n    </div>\n    <div id=\"acToast\" class=\"toast\" hidden></div>\n  </div></div>";
  var loaded = false;
  var ROOT = "https://sadiqalkitab.github.io/";
  function base() { return ROOT; }
  function loadScripts(cb) {
    if (loaded || window.MoroAuth) { cb && cb(); return; }
    var list = ["js/config.js?v=1", "js/auth.js?v=3", "js/account.js?v=2", "js/authors.js?v=2"];
    var i = 0;
    (function next() {
      if (i >= list.length) { loaded = true; cb && cb(); return; }
      var s = document.createElement("script");
      s.src = base() + list[i++];
      s.onload = next; s.onerror = next;
      document.body.appendChild(s);
    })();
  }
  function ensurePanel() {
    if (document.getElementById("account")) return;
    var d = document.createElement("div");
    d.innerHTML = MARKUP;
    document.body.appendChild(d.firstElementChild);
  }
  function open() {
    ensurePanel();
    loadScripts(function () {
      if (window.MoroAccount) window.MoroAccount.open();
      else { var sh = document.getElementById("account"); if (sh) sh.hidden = false; }
    });
  }
  function boot() {
    var b = document.getElementById("loginBtn");
    if (!b) return;
    b.addEventListener("click", function (e) { e.preventDefault(); open(); });
    var s = null;
    try { s = JSON.parse(localStorage.getItem("moro_session") || "null"); } catch (e) {}
    if (s && s.user) { b.textContent = "حسابي"; ensurePanel(); loadScripts(); }
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot); else boot();
  window.ABQOpenAccount = open;
})();
