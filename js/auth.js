(function () {
  "use strict";
  var cfg = window.MORO_SB;
  if (!cfg || !cfg.url || !cfg.key) return;
  var KEY = "moro_session";

  function read() {
    try { return JSON.parse(localStorage.getItem(KEY) || "null"); } catch (e) { return null; }
  }
  function save(s) {
    try {
      if (s) localStorage.setItem(KEY, JSON.stringify(s));
      else localStorage.removeItem(KEY);
    } catch (e) {}
  }
  function base() { return cfg.url; }
  function keyHdr() { return { "apikey": cfg.key, "Content-Type": "application/json" }; }

  var state = { session: read() };
  var listeners = [];
  function emit() { listeners.forEach(function (f) { try { f(state.session); } catch (e) {} }); }

  function signUp(email, password, meta) {
    return fetch(base() + "/auth/v1/signup?redirect_to=" + encodeURIComponent(location.origin + location.pathname), {
      method: "POST", headers: keyHdr(),
      body: JSON.stringify({ email: email, password: password, data: meta || {} })
    }).then(function (r) {
      return r.json().then(function (j) {
        if (!r.ok) throw new Error((j && (j.msg || j.error_description || j.message)) || "signup failed");
        if (j.access_token) { state.session = { access_token: j.access_token, refresh_token: j.refresh_token, got_at: Date.now(), user: j.user }; save(state.session); emit(); return { confirmed: true }; }
        return { confirmed: false };
      });
    });
  }

  function signIn(email, password) {
    return fetch(base() + "/auth/v1/token?grant_type=password", {
      method: "POST", headers: keyHdr(),
      body: JSON.stringify({ email: email, password: password })
    }).then(function (r) {
      return r.json().then(function (j) {
        if (!r.ok) throw new Error((j && (j.error_description || j.msg || j.message)) || "login failed");
        state.session = { access_token: j.access_token, refresh_token: j.refresh_token, got_at: Date.now(), user: j.user };
        save(state.session); emit();
        return state.session;
      });
    });
  }

  function signOut() {
    var s = state.session;
    state.session = null; save(null); emit();
    if (s && s.access_token) {
      fetch(base() + "/auth/v1/logout", { method: "POST", headers: { "apikey": cfg.key, "Authorization": "Bearer " + s.access_token } }).catch(function () {});
    }
  }

  function me(tok) {
    return fetch(base() + "/auth/v1/user", { headers: { "apikey": cfg.key, "Authorization": "Bearer " + tok } })
      .then(function (r) { return r.ok ? r.json() : null; }).catch(function () { return null; });
  }

  /* لو رجع من لينك تأكيد الإيميل: التوكن بييجي في الـhash */
  function fromHash() {
    var h = String(location.hash || "").replace(/^#/, "");
    if (!h || h.indexOf("access_token") < 0) return Promise.resolve(false);
    var p = {};
    h.split("&").forEach(function (kv) {
      var i = kv.indexOf("=");
      if (i > 0) p[decodeURIComponent(kv.slice(0, i))] = decodeURIComponent(kv.slice(i + 1).replace(/\+/g, " "));
    });
    if (!p.access_token) return Promise.resolve(false);
    var s = { access_token: p.access_token, refresh_token: p.refresh_token || null, got_at: Date.now(), user: null };
    state.session = s; save(s);
    try { history.replaceState(null, "", location.pathname + location.search); } catch (e) {}
    return me(s.access_token).then(function (u) {
      if (u) { s.user = u; save(s); }
      emit();
      return true;
    });
  }

  function refresh() {
    var s = state.session;
    if (!s || !s.refresh_token) return Promise.resolve(false);
    return fetch(base() + "/auth/v1/token?grant_type=refresh_token", {
      method: "POST", headers: keyHdr(),
      body: JSON.stringify({ refresh_token: s.refresh_token })
    }).then(function (r) {
      if (!r.ok) { state.session = null; save(null); emit(); return false; }
      return r.json().then(function (j) {
        state.session = { access_token: j.access_token, refresh_token: j.refresh_token, got_at: Date.now(), user: j.user || s.user };
        save(state.session); emit(); return true;
      });
    }).catch(function () { return false; });
  }

  function fresh() {
    var s = state.session;
    if (!s) return Promise.resolve(false);
    if (s.got_at && Date.now() - s.got_at < 45 * 60 * 1000) return Promise.resolve(true);
    return refresh();
  }

  window.MoroAuth = {
    session: function () { return state.session; },
    user: function () { return state.session ? state.session.user : null; },
    token: function () { return state.session ? state.session.access_token : null; },
    email: function () { var u = this.user(); return u ? u.email : null; },
    signUp: signUp,
    signIn: signIn,
    signOut: signOut,
    refresh: refresh,
    fresh: fresh,
    onChange: function (f) { listeners.push(f); f(state.session); },
    ready: fromHash().then(fresh).then(function () { emit(); return state.session; })
  };
})();
