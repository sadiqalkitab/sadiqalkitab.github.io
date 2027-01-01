(function () {
  "use strict";
  var panel = document.getElementById("cover");
  if (!panel) return;
  function v(id) { var e = document.getElementById(id); return e ? e.value.trim() : ""; }
  function toast(msg) {
    var t = document.getElementById("coverToast");
    if (!t) return;
    t.textContent = msg; t.hidden = false;
    clearTimeout(toast._t);
    toast._t = setTimeout(function () { t.hidden = true; }, 2600);
  }
  function build() {
    var lines = [
      "طلب غلاف — المساعد عبقرينو",
      "الاسم: " + (v("cTitle") || "—"),
      "الكاتب: " + (v("cAuthor") || "—"),
      "النوع: " + v("cGenre"),
      "عدد الصفحات: " + (v("cPages") || "—"),
      "نوع الورق: " + v("cPaper"),
      "ملاحظات: " + (v("cNotes") || "—")
    ];
    return lines.join("\n");
  }
  function copy(txt) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      return navigator.clipboard.writeText(txt);
    }
    return Promise.reject(new Error("no clipboard"));
  }
  document.getElementById("coverShare").addEventListener("click", function () {
    var txt = build();
    if (navigator.share) {
      navigator.share({ title: "طلب غلاف", text: txt }).catch(function () {
        copy(txt).then(function () { toast("اتنسخ — افتح شات المساعد عبقرينو والصقه"); })
                   .catch(function () { toast("مش قادر أشارك أو أنسخ"); });
      });
      return;
    }
    copy(txt).then(function () { toast("اتنسخ — افتح شات المساعد عبقرينو والصقه"); })
              .catch(function () { toast("النسخ مش مسموح في المتصفح ده"); });
  });
  document.getElementById("coverCopy").addEventListener("click", function () {
    copy(build()).then(function () { toast("اتنسخ — افتح شات المساعد عبقرينو والصقه"); })
                 .catch(function () { toast("النسخ مش مسموح في المتصفح ده"); });
  });
  document.getElementById("coverClose").addEventListener("click", function () { panel.hidden = true; });
  window.MoroCover = { open: function () { panel.hidden = false; var t = document.getElementById("cTitle"); if (t) t.focus(); } };
})();
