// Minimal host-side module registry (modular framework batch 1).
// Contract: docs/modular-framework-baseline-and-contract-2026-12-10.md section 5.
// A module calls window.PlannerModules.register({ id, name, owner, mount, init }).
// The registry calls init(ctx) once after the DOM is ready and the mount element exists,
// and isolates module errors so one failing module does not stop the others.
// Optional startNow: true (batch 11a, used by Planner only) calls init synchronously inside
// register() when the mount already exists, so a module that other scripts depend on keeps
// its original timing; without the mount it waits for the DOM like every other module.
// Plan B (contract gap and pilot doc section 5): a missing mount and an init() Promise that rejects
// are reported through AppLogger and the module status, instead of staying silent. ctx.reportError
// takes an optional action name so a module can say which step failed (default 'init').
(function (global) {
  'use strict';
  if (global.PlannerModules) return;

  const modules = new Map();

  function reportError(id, error, action) {
    const message = error && error.message ? error.message : String(error);
    const step = typeof action === 'string' && action ? action : 'init';
    try {
      if (global.AppLogger && typeof global.AppLogger.error === 'function') {
        global.AppLogger.error('Module:' + id, step, message, { moduleId: id });
        return;
      }
    } catch (e) { /* fall through to console */ }
    console.error('[PlannerModules] ' + id + ':', error);
  }

  function start(entry) {
    if (entry.status !== 'registered') return;
    const root = document.querySelector(entry.mount);
    if (!root) {
      entry.status = 'missing-mount';
      reportError(entry.id, new Error('Mount element not found: ' + entry.mount), 'mount');
      return;
    }
    const ctx = {
      id: entry.id,
      root,
      i18n: global.PlannerI18n || null,
      logger: global.AppLogger || null,
      workspace: global.PlannerWorkspace || null,
      // Read-only view of the sign-in state; modules never sign in or out.
      // getAuth reads through the PlannerCompanyContext compatibility alias at call time, so E2E specs
      // that overwrite the alias after page load still inject their test credentials (batch 5).
      auth: global.PlannerAuth ? Object.freeze({
        getAuth: () => (global.PlannerCompanyContext && typeof global.PlannerCompanyContext.getAuth === 'function'
          ? global.PlannerCompanyContext.getAuth() : global.PlannerAuth.getAuth()),
        isSignedIn: global.PlannerAuth.isSignedIn
      }) : null,
      reportError: (error, action) => reportError(entry.id, error, action)
    };
    try {
      const result = entry.init(ctx);
      entry.status = 'started';
      if (result && typeof result.then === 'function') {
        result.then(null, error => {
          entry.status = 'failed';
          reportError(entry.id, error);
        });
      }
    } catch (error) {
      entry.status = 'failed';
      reportError(entry.id, error);
    }
  }

  function whenReady(fn) {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', fn, { once: true });
    else fn();
  }

  function register(definition) {
    const d = definition || {};
    if (typeof d.id !== 'string' || !/^[a-z][a-z0-9-]*$/.test(d.id)) throw new Error('PlannerModules: invalid module id');
    if (typeof d.mount !== 'string' || !d.mount) throw new Error('PlannerModules: mount selector is required for ' + d.id);
    if (typeof d.init !== 'function') throw new Error('PlannerModules: init() is required for ' + d.id);
    if (modules.has(d.id)) throw new Error('PlannerModules: duplicate module id ' + d.id);
    const entry = { id: d.id, name: d.name || d.id, owner: d.owner || '', mount: d.mount, init: d.init, status: 'registered' };
    modules.set(d.id, entry);
    if (d.startNow === true && document.querySelector(entry.mount)) start(entry);
    else whenReady(() => start(entry));
    return entry.id;
  }

  function list() {
    return Array.from(modules.values(), m => ({ id: m.id, name: m.name, owner: m.owner, mount: m.mount, status: m.status }));
  }

  global.PlannerModules = Object.freeze({ register, list });
})(window);
