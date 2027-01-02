(function () {
  "use strict";
  var panel = document.getElementById("account");
  if (!panel || !window.MoroAuth) return;

  function val(id) { var e = document.getElementById(id); return e ? e.value.trim() : ""; }
  function toast(msg) {
    var t = document.getElementById("acToast");
    if (!t) return;
    t.textContent = msg; t.hidden = false;
    clearTimeout(toast._t);
    toast._t = setTimeout(function () { t.hidden = true; }, 4500);
  }
  function showSigned(s) {
    document.getElementById("acForm").hidden = !!s;
    document.getElementById("acSigned").hidden = !s;
    var lb = document.getElementById("loginBtn");
    if (lb) lb.textContent = s ? "حسابي" : "تسجيل الدخول";
    if (s && s.user) {
      var m = s.user.user_metadata || {};
      document.getElementById("acEmail").textContent = (s.user.email || "") +
        (m.full_name ? " — " + m.full_name : "") + (m.capacity ? " (" + m.capacity + ")" : "");
    }
  }

  document.getElementById("acIn").addEventListener("click", function () {
    var e = val("acUser"), p = val("acPass");
    if (!e || !p) { toast("اكتب البريد وكلمة السر"); return; }
    this.disabled = true;
    var b = this;
    window.MoroAuth.signIn(e, p).then(function () {
      b.disabled = false;
      toast("تم الدخول");
      document.getElementById("acPass").value = "";
    }).catch(function (err) {
      b.disabled = false;
      toast("الدخول فشل: " + (err.message || "بيانات غلط"));
    });
  });

  document.getElementById("acUp").addEventListener("click", function () {
    var e = val("acUser"), p = val("acPass"), nm = val("acName"), role = val("acRole");
    if (!e || !p) { toast("اكتب البريد وكلمة السر"); return; }
    if (!nm) { toast("اكتب اسمك — مطلوب"); return; }
    if (!role) { toast("اختار صفتك: كاتب / قارئ / ناشر / أخرى"); return; }
    if (p.length < 6) { toast("كلمة السر لازم ٦ حروف على الأقل"); return; }
    var b = this;
    b.disabled = true;
    window.MoroAuth.signUp(e, p, { full_name: nm, capacity: role }).then(function (res) {
      b.disabled = false;
      if (res.confirmed) { toast("تم إنشاء الحساب ودخلت على طول"); }
      else { toast("تم إنشاء الحساب — افتح الإيميل وأكّد الحساب بعدين ادخل"); }
      document.getElementById("acPass").value = "";
    }).catch(function (err) {
      b.disabled = false;
      toast("التسجيل فشل: " + (err.message || "جرّب تاني"));
    });
  });

  document.getElementById("acOut").addEventListener("click", function () {
    window.MoroAuth.signOut();
    toast("خرجت من الحساب");
  });

  document.getElementById("acClose").addEventListener("click", function () { panel.hidden = true; });

  window.MoroAuth.onChange(showSigned);

  window.MoroAccount = {
    open: function () { panel.hidden = false; }
  };
})();
