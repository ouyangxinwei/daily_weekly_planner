// Host-owned sign-in state (modular framework batch 3b).
// Moved out of src/planner/planner-core.js with unchanged behaviour:
// - the session shape ({ username, password }) and getAuth() result
//   ({ url, key, username, password } or null) are unchanged;
// - event names and timing are unchanged: planner-core still decides when to
//   announce, so 'planner-cloud-authenticated' and 'planner-auth-change'
//   fire at exactly the same points as before;
// - window.PlannerCompanyContext stays a plain, overwritable global because
//   E2E specs replace it after page load to inject test credentials.
// Design: docs/modular-framework-batch3-design-2026-12-10.md section 5.
// Security note (unchanged, tracked separately): getAuth() hands the plain
// password to callers; replacing it with tokens needs backend changes.
(function (global) {
  'use strict';
  if (global.PlannerAuth) return;

  let session = null;
  let configProvider = null;

  // Callers validate credentials before signing in (as before); no extra checks here
  // so the stored session is exactly what planner-core used to keep.
  function signIn(next) {
    session = Object.freeze({ username: next.username, password: next.password });
  }

  function signOut() {
    session = null;
  }

  function getSession() {
    return session;
  }

  function isSignedIn() {
    return Boolean(session && session.username);
  }

  function setConfigProvider(fn) {
    if (typeof fn !== 'function') throw new Error('PlannerAuth.setConfigProvider: function required');
    configProvider = fn;
  }

  // Same shape and same failure mode as the former planner-core implementation:
  // null when signed out; throws if the provider rejects an invalid config.
  function getAuth() {
    if (!session) return null;
    const config = configProvider ? configProvider() : {};
    return { ...config, username: session.username, password: session.password };
  }

  function announceSignedIn() {
    global.dispatchEvent(new CustomEvent('planner-cloud-authenticated'));
  }

  function announceSignedOut() {
    global.dispatchEvent(new CustomEvent('planner-auth-change'));
  }

  global.PlannerAuth = Object.freeze({
    signIn, signOut, getSession, isSignedIn, setConfigProvider, getAuth, announceSignedIn, announceSignedOut
  });

  // Compatibility alias read by Company, Diary and Repository Management.
  global.PlannerCompanyContext = Object.freeze({ getAuth: () => global.PlannerAuth.getAuth() });
})(window);
