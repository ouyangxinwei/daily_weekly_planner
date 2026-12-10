// Validates the minimal module registry and the Weather (batch 1) and Stock (batch 2) pilot wiring.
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

console.log('Module registry, Weather and Stock pilot validation passed.');
