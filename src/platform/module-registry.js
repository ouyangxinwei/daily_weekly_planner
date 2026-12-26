// Module registry: starts each business module once its mount element exists, hands it the host
// capabilities as ctx, and keeps one failing module from stopping the others.
//
// register({ id, mount, init, name?, owner?, workspace?, activate?, deactivate?, startNow? })
//   startNow    call init synchronously inside register() when the mount already exists
//   workspace   'plan' | 'language' | 'company' | 'ai'; activate / deactivate run when the current
//               workspace becomes / stops being this one (never for the first start)
import { WORKSPACES } from './shared/workspaces.js';

const ID_PATTERN = /^[a-z][a-z0-9-]*$/;
const modules = new Map();

function currentWorkspace() {
  const workspace = window.PlannerWorkspace;
  return typeof workspace?.current === 'function' ? workspace.current() : null;
}

function reportError(id, error, action) {
  const message = error?.message || String(error);
  const step = typeof action === 'string' && action ? action : 'init';
  try {
    if (typeof window.AppLogger?.error === 'function') {
      window.AppLogger.error('Module:' + id, step, message, { moduleId: id });
      return;
    }
  } catch { /* the logger failed: fall through to the console */ }
  console.error('[PlannerModules] ' + id + ':', error);
}

// Read-only view of the sign-in state. getAuth reads through the PlannerCompanyContext alias at call
// time, so tests that overwrite the alias after page load still inject their credentials.
function authView() {
  if (!window.PlannerAuth) return null;
  return Object.freeze({
    getAuth: () => (typeof window.PlannerCompanyContext?.getAuth === 'function'
      ? window.PlannerCompanyContext.getAuth()
      : window.PlannerAuth.getAuth()),
    isSignedIn: window.PlannerAuth.isSignedIn
  });
}

function createContext(id, root) {
  return {
    id,
    root,
    i18n: window.PlannerI18n || null,
    logger: window.AppLogger || null,
    workspace: window.PlannerWorkspace || null,
    auth: authView(),
    reportError: (error, action) => reportError(id, error, action)
  };
}

function start(entry) {
  if (entry.status !== 'registered') return;
  const root = document.querySelector(entry.mount);
  if (!root) {
    entry.status = 'missing-mount';
    entry.lastError = 'Mount element not found: ' + entry.mount;
    entry.failedAt = Date.now();
    entry.lastActionAt = entry.failedAt;
    entry.lastLifecycleAction = 'mount';
    reportError(entry.id, new Error(entry.lastError), 'mount');
    return;
  }
  entry.ctx = createContext(entry.id, root);
  entry.lastError = null;
  entry.lastLifecycleAction = 'init';
  entry.lastActionAt = Date.now();
  entry.active = entry.workspace !== null && currentWorkspace() === entry.workspace;
  const fail = error => {
    entry.status = 'failed';
    entry.lastError = error?.message || String(error);
    entry.failedAt = Date.now();
    entry.lastActionAt = entry.failedAt;
    reportError(entry.id, error);
  };
  try {
    const result = entry.init(entry.ctx);
    entry.status = 'started';
    entry.startedAt = Date.now();
    if (typeof result?.then === 'function') result.then(() => {
      entry.lastActionAt = Date.now();
    }, fail);
  } catch (error) {
    fail(error);
  }
}

function runHook(entry, name) {
  const hook = entry[name];
  if (typeof hook !== 'function') return;
  const report = error => {
    entry.lastError = error?.message || String(error);
    entry.lastActionAt = Date.now();
    reportError(entry.id, error, name);
  };
  entry.lastLifecycleAction = name;
  entry.lastActionAt = Date.now();
  try {
    const result = hook(entry.ctx);
    if (typeof result?.then === 'function') result.then(() => {
      entry.lastActionAt = Date.now();
    }, report);
  } catch (error) {
    report(error);
  }
}

function onWorkspaceChange() {
  const now = currentWorkspace();
  if (now === null) return;
  const started = [...modules.values()].filter(entry => entry.status === 'started' && entry.workspace !== null);
  const leaving = started.filter(entry => entry.active && entry.workspace !== now);
  const entering = started.filter(entry => !entry.active && entry.workspace === now);
  leaving.forEach(entry => { entry.active = false; runHook(entry, 'deactivate'); });
  entering.forEach(entry => { entry.active = true; runHook(entry, 'activate'); });
}

function whenReady(run) {
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', run, { once: true });
  else run();
}

function validate(definition) {
  const { id, mount, init, workspace } = definition;
  if (typeof id !== 'string' || !ID_PATTERN.test(id)) throw new Error('PlannerModules: invalid module id');
  if (typeof mount !== 'string' || !mount) throw new Error('PlannerModules: mount selector is required for ' + id);
  if (typeof init !== 'function') throw new Error('PlannerModules: init() is required for ' + id);
  if (modules.has(id)) throw new Error('PlannerModules: duplicate module id ' + id);
  if (workspace !== undefined && !WORKSPACES.includes(workspace)) throw new Error('PlannerModules: invalid workspace for ' + id);
  for (const name of ['activate', 'deactivate']) {
    if (definition[name] !== undefined && typeof definition[name] !== 'function') {
      throw new Error('PlannerModules: ' + name + ' must be a function for ' + id);
    }
  }
}

function register(definition) {
  const given = definition || {};
  validate(given);
  const entry = {
    id: given.id,
    name: given.name || given.id,
    owner: given.owner || '',
    mount: given.mount,
    init: given.init,
    status: 'registered',
    workspace: given.workspace || null,
    activate: given.activate || null,
    deactivate: given.deactivate || null,
    active: false,
    ctx: null,
    registeredAt: Date.now(),
    startedAt: null,
    failedAt: null,
    lastActionAt: Date.now(),
    lastLifecycleAction: 'register',
    lastError: null
  };
  modules.set(entry.id, entry);
  if (given.startNow === true && document.querySelector(entry.mount)) start(entry);
  else whenReady(() => start(entry));
  return entry.id;
}

const list = () => Array.from(modules.values(), ({
  id, name, owner, mount, status, workspace, active,
  registeredAt, startedAt, failedAt, lastActionAt, lastLifecycleAction, lastError
}) => ({
  id, name, owner, mount, status, workspace, active,
  registeredAt, startedAt, failedAt, lastActionAt, lastLifecycleAction, lastError
}));

if (!window.PlannerModules) {
  window.addEventListener('planner-workspace-change', onWorkspaceChange);
  window.PlannerModules = Object.freeze({ register, list });
}
