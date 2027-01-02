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
    return fetch(base() + "/auth/v1/signup", {
      method: "POST", headers: keyHdr(),
      body: JSON.stringify({ email: email, password: password, data: meta || {} })
    }).then(function (r) {
      return r.json().then(function (j) {
        if (!r.ok) throw new Error((j && (j.msg || j.error_description || j.message)) || "signup failed");
        if (j.access_token) { state.session = { access_token: j.access_token, refresh_token: j.refresh_token, user: j.user }; save(state.session); emit(); return { confirmed: true }; }
        return { confirmed: false };
      });
    });
  }

  function signIn(email, password) {
    return fetch(base() + "/auth/v1/token?grant_type=password", {
      method: "POST", headers: keyHdr(),
      body: JSON.stringify({ email: email, password: password, data: meta || {} })
    }).then(function (r) {
      return r.json().then(function (j) {
        if (!r.ok) throw new Error((j && (j.error_description || j.msg || j.message)) || "login failed");
        state.session = { access_token: j.access_token, refresh_token: j.refresh_token, user: j.user };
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

  window.MoroAuth = {
    session: function () { return state.session; },
    user: function () { return state.session ? state.session.user : null; },
    token: function () { return state.session ? state.session.access_token : null; },
    email: function () { var u = this.user(); return u ? u.email : null; },
    signUp: signUp,
    signIn: signIn,
    signOut: signOut,
    onChange: function (f) { listeners.push(f); f(state.session); }
  };
})();
