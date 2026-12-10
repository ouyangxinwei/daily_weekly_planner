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
// Lifecycle L1 (docs/modular-framework-lifecycle-design-2026-12-10.md section 3): a module may declare
// workspace ('plan' | 'language' | 'company' | 'ai') with optional activate(ctx) / deactivate(ctx).
// The registry listens to planner-workspace-change once and calls activate when the current workspace
// becomes the module's workspace again, deactivate when it stops being it. Not called at first start
// (init does the first render). Hook errors are reported as 'activate' / 'deactivate'; status stays 'started'.
(function (global) {
  'use strict';
  if (global.PlannerModules) return;

  const modules = new Map();
  const WORKSPACES = ['plan', 'language', 'company', 'ai'];

  function currentWorkspace() {
    const ws = global.PlannerWorkspace;
    return ws && typeof ws.current === 'function' ? ws.current() : null;
  }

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
    entry.ctx = ctx;
    entry.active = entry.workspace !== null && currentWorkspace() === entry.workspace;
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

  function runHook(entry, name) {
    const hook = entry[name];
    if (typeof hook !== 'function') return;
    try {
      const result = hook(entry.ctx);
      if (result && typeof result.then === 'function') result.then(null, error => reportError(entry.id, error, name));
    } catch (error) {
      reportError(entry.id, error, name);
    }
  }

  function onWorkspaceChange() {
    const now = currentWorkspace();
    if (now === null) return;
    const started = Array.from(modules.values()).filter(m => m.status === 'started' && m.workspace !== null);
    const leaving = started.filter(m => m.active && m.workspace !== now);
    const entering = started.filter(m => !m.active && m.workspace === now);
    leaving.forEach(m => { m.active = false; runHook(m, 'deactivate'); });
    entering.forEach(m => { m.active = true; runHook(m, 'activate'); });
  }

  if (typeof global.addEventListener === 'function') global.addEventListener('planner-workspace-change', onWorkspaceChange);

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
    if (d.workspace !== undefined && !WORKSPACES.includes(d.workspace)) throw new Error('PlannerModules: invalid workspace for ' + d.id);
    ['activate', 'deactivate'].forEach(name => {
      if (d[name] !== undefined && typeof d[name] !== 'function') throw new Error('PlannerModules: ' + name + ' must be a function for ' + d.id);
    });
    const entry = {
      id: d.id, name: d.name || d.id, owner: d.owner || '', mount: d.mount, init: d.init, status: 'registered',
      workspace: d.workspace || null, activate: d.activate || null, deactivate: d.deactivate || null, active: false, ctx: null
    };
    modules.set(d.id, entry);
    if (d.startNow === true && document.querySelector(entry.mount)) start(entry);
    else whenReady(() => start(entry));
    return entry.id;
  }

  function list() {
    return Array.from(modules.values(), m => ({ id: m.id, name: m.name, owner: m.owner, mount: m.mount, status: m.status, workspace: m.workspace, active: m.active }));
  }

  global.PlannerModules = Object.freeze({ register, list });
})(window);
