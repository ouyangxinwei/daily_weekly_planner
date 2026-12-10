// Validates the minimal module registry, the Weather (batch 1) and Stock (batch 2) pilot wiring,
// and the host-owned workspace switching in workspace-shell.js (batch 3a).
import fs from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';

const html = fs.readFileSync('index.html', 'utf8');
const sw = fs.readFileSync('sw.js', 'utf8');
const registrySource = fs.readFileSync('module-registry.js', 'utf8');
const weather = fs.readFileSync('src/weather/weather-dashboard.js', 'utf8');
const stock = fs.readFileSync('src/stock/stock-dashboard.js', 'utf8');

// Wiring: registry is loaded before Weather and is cached by the service worker.
const regIdx = html.indexOf('<script src="./module-registry.js"></script>');
const weatherIdx = html.indexOf('<script src="./src/weather/weather-dashboard.js"></script>');
assert.ok(regIdx > 0, 'index.html loads module-registry.js');
assert.ok(weatherIdx > regIdx, 'module-registry.js loads before the Weather module');
assert.match(sw, /'\.\/module-registry\.js'/, 'sw.js caches module-registry.js');
assert.match(weather, /PlannerModules\.register\(\{id:'weather'[^}]*mount:'#weather-dashboard'/, 'Weather registers through the registry');
assert.match(weather, /planner:weather-dashboard:v2/, 'Weather storage key is unchanged');

// Stock (batch 2): registered after the registry, reads the language via ctx.i18n, storage key and API unchanged.
const stockIdx = html.indexOf('<script src="./src/stock/stock-dashboard.js"></script>');
assert.ok(stockIdx > regIdx, 'module-registry.js loads before the Stock module');
assert.ok(html.indexOf('<script src="./i18n.js"></script>') < regIdx, 'i18n.js loads before the registry so ctx.i18n is available');
assert.match(stock, /PlannerModules\.register\(\{ id: 'stock'[^}]*mount: '#stock-dashboard'/, 'Stock registers through the registry');
assert.match(stock, /function init\(ctx\) \{\s*if \(ctx && ctx\.i18n\) i18n = ctx\.i18n;/, 'Stock takes i18n from the registry context');
assert.match(stock, /\(i18n \|\| window\.PlannerI18n\)\?\.getLanguage/, 'Stock reads the language from ctx.i18n with a global fallback');
assert.match(stock, /planner:stock-dashboard:v1/, 'Stock storage key is unchanged');
assert.match(stock, /functions\/v1\/stock-market-api/, 'Stock API is unchanged');
assert.ok(fs.existsSync('tests/e2e/stock-dashboard.spec.js'), 'Stock has a dedicated E2E spec');

// Behaviour: run the registry in a minimal fake DOM.
function makeEnv(readyState) {
  const listeners = {};
  const errors = [];
  const mounts = { '#ok': { id: 'ok' } };
  const document = {
    readyState,
    querySelector: sel => mounts[sel] || null,
    addEventListener: (type, fn) => { listeners[type] = fn; }
  };
  const window = {};
  const console = { error: (...args) => errors.push(args) };
  vm.runInNewContext(registrySource, { window, document, console });
  return { window, document, listeners, errors };
}

{
  const env = makeEnv('complete');
  const api = env.window.PlannerModules;
  assert.ok(Object.isFrozen(api), 'PlannerModules is frozen');
  let ctxSeen = null;
  api.register({ id: 'demo', mount: '#ok', init: ctx => { ctxSeen = ctx; } });
  assert.equal(ctxSeen.root.id, 'ok', 'init receives the mount element as ctx.root');
  assert.equal(ctxSeen.id, 'demo');
  assert.equal(typeof ctxSeen.reportError, 'function');

  api.register({ id: 'broken', mount: '#ok', init: () => { throw new Error('boom'); } });
  api.register({ id: 'after-broken', mount: '#ok', init: () => {} });
  api.register({ id: 'no-mount', mount: '#missing', init: () => { throw new Error('should not run'); } });
  const status = Object.fromEntries(api.list().map(m => [m.id, m.status]));
  assert.deepEqual(status, { demo: 'started', broken: 'failed', 'after-broken': 'started', 'no-mount': 'missing-mount' });
  assert.equal(env.errors.length, 1, 'a failing module is reported once and does not stop others');

  assert.throws(() => api.register({ id: 'demo', mount: '#ok', init() {} }), /duplicate/);
  assert.throws(() => api.register({ id: 'Bad Id', mount: '#ok', init() {} }), /invalid module id/);
  assert.throws(() => api.register({ id: 'x', mount: '#ok' }), /init\(\) is required/);
}

{
  const env = makeEnv('loading');
  let started = 0;
  env.window.PlannerModules.register({ id: 'late', mount: '#ok', init: () => { started++; } });
  assert.equal(started, 0, 'init waits for DOMContentLoaded while loading');
  env.listeners.DOMContentLoaded();
  assert.equal(started, 1);
}

// Batch 3a: workspace switching is owned by the host.
const shellSource = fs.readFileSync('workspace-shell.js', 'utf8');
const language = fs.readFileSync('src/language-learning/language-workspace.js', 'utf8');
const shellIdx = html.indexOf('<script src="./workspace-shell.js"></script>');
assert.ok(shellIdx > regIdx && shellIdx < weatherIdx, 'workspace-shell.js loads after the registry and before the modules');
assert.ok(shellIdx < html.indexOf('language-workspace.js?v='), 'workspace-shell.js loads before the Language Learning module');
assert.match(sw, /'\.\/workspace-shell\.js'/, 'sw.js caches workspace-shell.js');
assert.ok(!/window\.PlannerWorkspace\s*=/.test(language), 'Language Learning no longer defines PlannerWorkspace');
assert.ok(!/workspace-(plan|language|company|ai)'\)\?\.addEventListener/.test(language), 'Language Learning no longer binds the workspace buttons');
assert.match(language, /addEventListener\('planner-workspace-change', \(\) => \{ if \(isLanguageWorkspace\(\)\) render\(\); \}\)/, 'Language Learning re-renders on workspace change');
assert.match(registrySource, /workspace: global\.PlannerWorkspace \|\| null/, 'registry ctx exposes the workspace API');

function makeShellEnv(saved) {
  const dataset = {};
  const buttons = {};
  for (const id of ['plan', 'language', 'company', 'ai']) {
    const attrs = {}, handlers = {};
    buttons[id] = { attrs, handlers, setAttribute: (k, v) => { attrs[k] = v; }, addEventListener: (t, fn) => { handlers[t] = fn; } };
  }
  const store = {};
  const events = [];
  const document = {
    readyState: 'complete',
    documentElement: { dataset },
    getElementById: id => buttons[id.replace('workspace-', '')] || null,
    addEventListener: () => {}
  };
  if (saved && saved !== 'plan') dataset.workspace = saved;
  const window = { dispatchEvent: e => events.push(e.type) };
  class CustomEvent { constructor(type) { this.type = type; } }
  const localStorage = { setItem: (k, v) => { store[k] = v; } };
  vm.runInNewContext(shellSource, { window, document, localStorage, CustomEvent });
  return { api: window.PlannerWorkspace, dataset, buttons, store, events };
}

{
  const env = makeShellEnv('company');
  assert.ok(Object.isFrozen(env.api));
  assert.equal(env.api.current(), 'company', 'restores the workspace set by the boot script');
  assert.equal(env.buttons.company.attrs['aria-pressed'], 'true');
  assert.equal(env.buttons.plan.attrs['aria-pressed'], 'false');
  assert.deepEqual(env.events, [], 'boot sync does not dispatch planner-workspace-change');

  env.buttons.language.handlers.click();
  assert.equal(env.dataset.workspace, 'language');
  assert.equal(env.store['personal-planner:active-workspace:v1'], 'language');
  assert.equal(env.buttons.language.attrs['aria-pressed'], 'true');
  assert.deepEqual(env.events, ['planner-workspace-change'], 'button click dispatches one event');

  env.buttons.plan.handlers.click();
  assert.ok(!('workspace' in env.dataset), 'plan removes data-workspace');
  assert.equal(env.store['personal-planner:active-workspace:v1'], 'plan');
  assert.equal(env.api.current(), 'plan');

  assert.equal(env.api.set('unknown'), 'plan', 'unknown workspace falls back to plan');
  env.api.set('ai', { notify: false });
  assert.equal(env.events.length, 3, 'notify:false suppresses the event');
}

console.log('Module registry, Weather, Stock and workspace shell validation passed.');
