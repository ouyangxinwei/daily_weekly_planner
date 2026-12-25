// Validates the minimal module registry, the Weather (batch 1) and Stock (batch 2) pilot wiring,
// the host-owned workspace switching in workspace-shell.js (batch 3a)
// the host-owned sign-in state in auth-context.js (batch 3b)
// AI Management registered with ctx.i18n / ctx.workspace (batch 4)
// Diary registered with ctx.i18n / ctx.auth (batch 5)
// Learning Meetings registered with ctx.i18n (batch 6)
// Repository Management registered with ctx.i18n / ctx.auth (batch 7)
// Language Learning (ES module) registered with ctx.workspace on a static mount (batch 8)
// Agent registered without shared context (batch 9)
// Company registered as one module through company-module.js (batch 10a)
// Company reading auth, i18n and workspace through ctx with fallbacks (batch 10b)
// Planner registering its end-of-file boot block with startNow (batch 11a)
// and Planner running its former top-level statements from startPlanner in the original order (batch 11b).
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

// Weather rollout of the Stock pilot: ctx is passed to init, mount from ctx.root, failures through ctx.reportError.
assert.match(weather, /mount:'#weather-dashboard',workspace:'plan',init,activate:\(\)=>refresh\(false\)\}\)/, 'Weather passes init itself (so it receives ctx) and refreshes on return to plan (lifecycle L4)');
assert.match(stock, /mount: '#stock-dashboard', workspace: 'plan', init, activate: \(\) => refresh\(false\) \}\)/, 'Stock refreshes on return to plan (lifecycle L4)');
assert.match(weather, /function init\(ctx\)\{if\(ctx&&ctx\.i18n\)i18n=ctx\.i18n;if\(ctx&&ctx\.root\)mountRoot=ctx\.root;if\(ctx&&typeof ctx\.reportError==='function'\)reportError=ctx\.reportError;/, 'Weather keeps ctx.root and ctx.reportError');
assert.match(weather, /root=\(\)=>mountRoot\|\|document\.getElementById\('weather-dashboard'\)/, 'Weather keeps the id lookup only as the legacy fallback');
assert.match(weather, /catch\(e\)\{if\(reportError\)reportError\(e,'refresh'\);/, 'Weather reports request failures as the refresh step');
assert.match(weather, /addEventListener\('DOMContentLoaded',\(\)=>init\(\),\{once:true\}\)/, 'the legacy boot path does not pass the DOM event as ctx');
assert.equal((weather.match(/window\.[A-Za-z0-9]+/g) || []).filter(g => !['window.PlannerModules', 'window.PlannerI18n', 'window.addEventListener'].includes(g)).length, 0, 'Weather reads no other globals (PlannerI18n only as the i18n fallback)');
await (async () => {
  const node = () => ({ dataset: {}, attrs: {}, className: '', textContent: '', disabled: false, children: [], append(...c) { this.children.push(...c); }, replaceChildren() { this.children = []; }, addEventListener() {}, setAttribute(k, v) { this.attrs[k] = v; }, querySelector() { return null; } });
  const parts = {};
  const host = node();
  host.querySelector = sel => (parts[sel] ||= node());
  let lookups = 0;
  const reported = [];
  const document = { readyState: 'complete', getElementById() { lookups++; return null; }, createElement: () => node(), addEventListener() {} };
  const window = { addEventListener() {}, PlannerModules: { register(d) { d.init({ root: host, reportError: (e, action) => reported.push({ e, action }) }); } } };
  const localStorage = { getItem: () => null, setItem() {} };
  const fetch = () => Promise.reject(new Error('offline'));
  vm.runInNewContext(weather, { window, document, localStorage, fetch, AbortController, URLSearchParams, setTimeout, clearTimeout, Intl, console });
  await new Promise(r => setTimeout(r, 0));
  assert.equal(lookups, 0, 'Weather started through the registry does not look up its mount by id');
  assert.equal(host.dataset.initialized, 'true', 'Weather initialises the ctx.root element');
  assert.equal(reported.length, 1, 'Weather reports a failed request once through ctx.reportError');
  assert.equal(reported[0].e.message, 'offline', 'Weather reports the original error');
  assert.equal(reported[0].action, 'refresh', 'Weather names the refresh step');
  assert.equal(parts['[data-weather-status]'].textContent, '天气暂时无法获取，请稍后重试', 'Weather still shows the failure message');
  assert.equal(parts['.weather-dashboard-title'].textContent, '东京 · 横滨天气', 'Weather defaults to Chinese without i18n');
})();

// D5: Weather text follows ctx.i18n (zh/en/ja) and re-renders on planner-language-change.
assert.match(weather, /const COPY=\{\nzh:\{title:'东京 · 横滨天气'/, 'Weather keeps the Chinese text as the default table');
await (async () => {
  const node = () => ({ dataset: {}, attrs: {}, textContent: '', disabled: false, children: [], append(...c) { this.children.push(...c); }, replaceChildren() { this.children = []; }, addEventListener() {}, setAttribute(k, v) { this.attrs[k] = v; }, querySelector() { return null; } });
  const parts = {};
  const host = node();
  host.querySelector = sel => (parts[sel] ||= node());
  let language = 'en';
  const listeners = {};
  const document = { readyState: 'complete', getElementById: () => null, createElement: () => node(), addEventListener() {} };
  const window = { addEventListener: (type, fn) => { listeners[type] = fn; }, PlannerModules: { register(d) { d.init({ i18n: { getLanguage: () => language }, root: host, reportError() {} }); } } };
  const day = n => ({ time: Array.from({ length: 7 }, (_, i) => new Date(Date.now() + 9 * 36e5 + i * 864e5).toISOString().slice(0, 10)), weather_code: Array(7).fill(0), temperature_2m_max: Array(7).fill(10), temperature_2m_min: Array(7).fill(2), precipitation_probability_max: Array(7).fill(0), precipitation_sum: Array(7).fill(0), wind_speed_10m_max: Array(7).fill(5) });
  const cached = JSON.stringify({ fetchedAt: Date.now(), data: [{ current: { temperature_2m: 9, weather_code: 0, wind_speed_10m: 4 }, daily: day() }, { current: { temperature_2m: 8, weather_code: 3, wind_speed_10m: 6 }, daily: day() }] });
  const localStorage = { getItem: () => cached, setItem() {} };
  vm.runInNewContext(weather, { window, document, localStorage, fetch: () => Promise.reject(new Error('unused')), AbortController, URLSearchParams, setTimeout, clearTimeout, Intl, console });
  await new Promise(r => setTimeout(r, 0));
  const texts = n => [n.textContent, ...n.children.flatMap(texts)];
  const gridText = () => texts(parts['[data-weather-cities]']).join(' ');
  assert.equal(parts['.weather-dashboard-title'].textContent, 'Tokyo · Yokohama Weather', 'Weather shows the English title');
  assert.equal(host.attrs['aria-label'], 'Tokyo and Yokohama weather');
  assert.equal(parts['[data-weather-status]'].textContent, '10-minute cache is valid; no new request sent', 'the status message follows the language');
  assert.equal(parts['[data-weather-refresh]'].textContent, 'Refresh');
  assert.match(gridText(), /Tokyo .*Next 7 days .*Now 9\.0°C · Clear · Wind 4 km\/h/, 'city cards use English text');
  assert.ok(!/[一-鿿]/.test(gridText()), 'no Chinese text in the English city cards');
  language = 'ja';
  listeners['planner-language-change']();
  assert.equal(parts['.weather-dashboard-title'].textContent, '東京・横浜の天気', 'a language change re-renders in Japanese');
  assert.equal(parts['[data-weather-status]'].textContent, '10分間のキャッシュが有効なため、新しいリクエストは送信していません', 'the last status is kept and translated');
  assert.match(gridText(), /東京 .*今後7日間 .*現在 9\.0°C · 晴れ/, 'city cards use Japanese text');
  language = 'zh';
  listeners['planner-language-change']();
  assert.match(gridText(), /东京 .*未来 7 天 .*现在 9\.0°C · 晴 · 风 4 km\/h/, 'Chinese text is unchanged from before D5');
})();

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
// D6: Agent has a dedicated E2E spec; every agent-api call is answered by page.route, nothing reaches the real API.
{
  const agentSpec = fs.readFileSync('tests/e2e/agent-workspace.spec.js', 'utf8');
  assert.match(agentSpec, /await page\.route\(API \+ '\/\*\*'/, 'the Agent spec routes all agent-api calls');
  assert.ok(!/route\.continue\(|route\.fallback\(/.test(agentSpec), 'the Agent spec never lets a request through to the real API');
}

// Stock independence pilot: mount from ctx.root, request failures reported through ctx.reportError.
assert.match(stock, /if \(ctx && ctx\.root\) mountRoot = ctx\.root;/, 'Stock takes its mount element from ctx.root');
assert.match(stock, /const root = \(\) => mountRoot \|\| document\.getElementById\('stock-dashboard'\);/, 'Stock keeps the id lookup only as the legacy fallback');
assert.match(stock, /if \(ctx && typeof ctx\.reportError === 'function'\) reportError = ctx\.reportError;/, 'Stock keeps ctx.reportError');
assert.match(stock, /catch \(error\) \{\s*if \(reportError\) reportError\(error, 'refresh'\);/, 'Stock reports request failures as the refresh step');
assert.equal((stock.match(/window\.[A-Za-z0-9]+/g) || []).filter(g => !['window.PlannerI18n', 'window.addEventListener', 'window.PlannerModules'].includes(g)).length, 0, 'Stock reads no other globals');
await (async () => {
  const node = () => ({ dataset: {}, className: '', textContent: '', disabled: false, children: [], append(...c) { this.children.push(...c); }, replaceChildren() { this.children = []; }, addEventListener() {}, querySelector() { return null; } });
  const parts = {};
  const host = node();
  host.querySelector = sel => (parts[sel] ||= node());
  let lookups = 0;
  const reported = [];
  const document = { readyState: 'complete', getElementById() { lookups++; return null; }, createElement: () => node(), addEventListener() {} };
  const window = { addEventListener() {}, PlannerModules: { register(d) { d.init({ i18n: { getLanguage: () => 'en' }, root: host, reportError: (e, action) => reported.push({ e, action }) }); } } };
  const store = {};
  const localStorage = { getItem: k => store[k] ?? null, setItem: (k, v) => { store[k] = v; } };
  const fetch = () => Promise.reject(new Error('offline'));
  vm.runInNewContext(stock, { window, document, localStorage, fetch, AbortController, setTimeout, clearTimeout, Intl, console });
  await new Promise(r => setTimeout(r, 0));
  assert.equal(lookups, 0, 'Stock started through the registry does not look up its mount by id');
  assert.equal(host.dataset.initialized, 'true', 'Stock initialises the ctx.root element');
  assert.equal(reported.length, 1, 'Stock reports a failed request once through ctx.reportError');
  assert.equal(reported[0].e.message, 'offline', 'Stock reports the original error');
  assert.equal(reported[0].action, 'refresh', 'Stock names the refresh step');
  assert.equal(parts['[data-stock-status]'].textContent, 'Stock data is temporarily unavailable. Please try again.', 'Stock still shows the failure message');
})();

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
  assert.equal(env.errors.length, 2, 'a failing module and a missing mount are each reported once (plan B) and do not stop others');
  assert.match(String(env.errors[1][1].message), /Mount element not found: #missing/, 'the missing mount is named in the report');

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

// Batch 11a: startNow starts synchronously while the page is still loading when the mount exists.
{
  const env = makeEnv('loading');
  const order = [];
  env.window.PlannerModules.register({ id: 'now', mount: '#ok', startNow: true, init: () => order.push('now') });
  order.push('after-register');
  assert.deepEqual(order, ['now', 'after-register'], 'startNow calls init inside register()');
  assert.equal(env.window.PlannerModules.list().find(m => m.id === 'now').status, 'started');
  assert.equal(env.listeners.DOMContentLoaded, undefined, 'startNow with a mount does not wait for DOMContentLoaded');
  env.window.PlannerModules.register({ id: 'now-missing', mount: '#missing', startNow: true, init: () => order.push('missing') });
  assert.equal(typeof env.listeners.DOMContentLoaded, 'function', 'startNow without the mount waits for the DOM');
  env.listeners.DOMContentLoaded();
  assert.equal(env.window.PlannerModules.list().find(m => m.id === 'now-missing').status, 'missing-mount');
  env.window.PlannerModules.register({ id: 'now-broken', mount: '#ok', startNow: true, init: () => { throw new Error('boom'); } });
  assert.equal(env.window.PlannerModules.list().find(m => m.id === 'now-broken').status, 'failed', 'startNow errors are isolated');
  assert.equal(env.errors.length, 2, 'the missing mount and the startNow error are each reported once');
  env.window.PlannerModules.register({ id: 'truthy-only', mount: '#ok', startNow: 1, init: () => order.push('truthy') });
  assert.ok(!order.includes('truthy'), 'only startNow === true starts immediately');
}

// Plan B: every registered mount is static markup in index.html, so a deleted mount fails here
// instead of leaving the module silently unstarted (the Agent dialog was lost in 5d6fca0 and restored in 015b246).
for (const id of ['app-shell', 'weather-dashboard', 'stock-dashboard', 'aiwm-app', 'development-diary', 'learning-meetings-workspace', 'repository-management-dialog', 'language-workspace-root', 'agent-workspace-dialog', 'company-workspace-root']) {
  assert.equal((html.match(new RegExp('id="' + id + '"', 'g')) || []).length, 1, 'index.html has exactly one #' + id + ' mount');
}
// Plan B: missing mounts and rejected init() Promises reach AppLogger; ctx.reportError takes an action name.
await (async () => {
  const env = makeEnv('complete');
  const logged = [];
  env.window.AppLogger = { error: (module, fn, message, details) => logged.push({ module, fn, message, details }) };
  const api = env.window.PlannerModules;
  let ctxSeen = null;
  api.register({ id: 'named', mount: '#ok', init: ctx => { ctxSeen = ctx; } });
  ctxSeen.reportError(new Error('fetch failed'), 'refresh');
  ctxSeen.reportError(new Error('no action'));
  api.register({ id: 'gone', mount: '#missing', init: () => {} });
  let rejectInit;
  api.register({ id: 'async-bad', mount: '#ok', init: () => new Promise((_, reject) => { rejectInit = reject; }) });
  api.register({ id: 'async-ok', mount: '#ok', init: () => Promise.resolve() });
  const statusOf = id => api.list().find(m => m.id === id).status;
  assert.equal(statusOf('async-bad'), 'started', 'an async init counts as started until it settles');
  rejectInit(new Error('async boom'));
  await new Promise(r => setTimeout(r, 0));
  assert.equal(statusOf('async-bad'), 'failed', 'a rejected init() Promise marks the module failed');
  assert.equal(statusOf('async-ok'), 'started', 'a resolved init() Promise keeps the module started');
  assert.equal(statusOf('gone'), 'missing-mount');
  assert.deepEqual(logged.map(l => [l.module, l.fn, l.message]), [
    ['Module:named', 'refresh', 'fetch failed'],
    ['Module:named', 'init', 'no action'],
    ['Module:gone', 'mount', 'Mount element not found: #missing'],
    ['Module:async-bad', 'init', 'async boom']
  ], 'reports carry the module id, the action name and the message');
  assert.equal(logged[0].details.moduleId, 'named', 'details carry the module id');
  assert.equal(env.errors.length, 0, 'with AppLogger present nothing goes to console.error');
})();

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

// Batch 3b: sign-in state is owned by the host.
const authSource = fs.readFileSync('auth-context.js', 'utf8');
const core = fs.readFileSync('src/planner/planner-core.js', 'utf8');
const authIdx = html.indexOf('<script src="./auth-context.js"></script>');
assert.ok(authIdx > shellIdx && authIdx < html.indexOf('<script src="./src/planner/planner-core.js"></script>'), 'auth-context.js loads after workspace-shell.js and before planner-core.js');
assert.ok(authIdx < html.indexOf('src/company/company-module.js') && authIdx < html.indexOf('src/diary/diary.js'), 'auth-context.js loads before its consumers');
assert.match(sw, /'\.\/auth-context\.js'/, 'sw.js caches auth-context.js');
assert.ok(!/\bcloudSession\b/.test(core), 'planner-core no longer keeps its own cloudSession');
assert.ok(!/window\.PlannerCompanyContext\s*=/.test(core), 'planner-core no longer defines PlannerCompanyContext');
assert.ok(core.includes('window.PlannerAuth.setConfigProvider(getCloudConfig);'), 'planner-core provides the cloud config to the host');
assert.ok(!core.includes("new CustomEvent('planner-cloud-authenticated')") && !core.includes("new CustomEvent('planner-auth-change')"), 'auth events are dispatched by the host');
// Event timing is unchanged: sign in, update UI, then announce; sign out, reset UI, then announce.
const gateLogin = core.indexOf('window.PlannerAuth.signIn({username,password});$(\'access-error\')');
assert.ok(gateLogin > 0 && gateLogin < core.indexOf('updateCloudUI();', gateLogin) && core.indexOf('updateCloudUI();', gateLogin) < core.indexOf('window.PlannerAuth.announceSignedIn();', gateLogin), 'gate login order: signIn -> updateCloudUI -> announceSignedIn');
const logout = core.indexOf('window.PlannerAuth.signOut();');
assert.ok(logout > 0 && logout < core.indexOf('gate.hidden=false', logout) && core.indexOf('gate.hidden=false', logout) < core.indexOf('window.PlannerAuth.announceSignedOut();', logout), 'logout order: signOut -> show gate -> announceSignedOut');
assert.equal(core.split('window.PlannerAuth.announceSignedIn();').length - 1, 1, 'only the gate login announces sign-in (sync dialog login never did)');
assert.match(registrySource, /auth: global\.PlannerAuth \? Object\.freeze\(\{/, 'registry ctx exposes a read-only auth view');
assert.ok(!/signIn|signOut|announce/.test(registrySource), 'registry ctx never exposes sign-in, sign-out or announce');

{
  const events = [];
  const window = { dispatchEvent: e => events.push(e.type) };
  class CustomEvent { constructor(type) { this.type = type; } }
  vm.runInNewContext(authSource, { window, CustomEvent });
  const auth = window.PlannerAuth;
  const plain = v => JSON.parse(JSON.stringify(v)); // objects from the vm realm have a different prototype
  assert.ok(Object.isFrozen(auth));
  assert.equal(auth.getAuth(), null, 'signed out: getAuth() is null');
  assert.equal(window.PlannerCompanyContext.getAuth(), null, 'alias delegates while signed out');
  assert.equal(auth.isSignedIn(), false);
  auth.setConfigProvider(() => ({ url: 'https://example.supabase.co', key: 'public-key' }));
  auth.signIn({ username: 'u', password: 'p' });
  assert.equal(auth.isSignedIn(), true);
  assert.deepEqual(plain(auth.getSession()), { username: 'u', password: 'p' });
  assert.deepEqual(plain(auth.getAuth()), { url: 'https://example.supabase.co', key: 'public-key', username: 'u', password: 'p' }, 'getAuth() keeps the former shape');
  assert.deepEqual(plain(window.PlannerCompanyContext.getAuth()), plain(auth.getAuth()), 'alias returns the same auth');
  assert.deepEqual(events, [], 'signIn alone does not dispatch events');
  auth.announceSignedIn();
  auth.signOut();
  assert.equal(auth.getAuth(), null);
  auth.announceSignedOut();
  assert.deepEqual(events, ['planner-cloud-authenticated', 'planner-auth-change'], 'event names are unchanged');
  auth.signIn({ username: 'u', password: 'p' });
  auth.setConfigProvider(() => { throw new Error('bad config'); });
  assert.throws(() => auth.getAuth(), /bad config/, 'invalid config still throws, as before');
  const stub = { getAuth: () => 'stub' };
  window.PlannerCompanyContext = stub;
  assert.equal(window.PlannerCompanyContext, stub, 'alias stays overwritable for E2E stubs');
}

// Batch 4: AI Management starts through the registry and uses ctx.i18n / ctx.workspace.
const ai = fs.readFileSync('src/ai-management/ai-management-workspace.js', 'utf8');
assert.ok(html.indexOf('src="./src/ai-management/ai-management-workspace.js"') > shellIdx, 'AI Management loads after the registry and workspace shell');
assert.match(ai, /PlannerModules\.register\(\{id:'ai-management'[^}]*mount:'#aiwm-app',workspace:'ai',init,activate:\(\)=>render\(\)\}\)/, 'AI Management registers through the registry with the ai workspace and an activate hook (lifecycle L2)');
assert.match(ai, /else\{init\(\);window\.addEventListener\('planner-workspace-change',/, 'only the legacy path keeps its own workspace listener');
assert.equal((ai.match(/planner-workspace-change/g) || []).length, 1, 'AI Management has no workspace listener inside init');
assert.match(ai, /function init\(ctx\)\{\nif\(ctx\)\{i18n=ctx\.i18n\|\|null;workspace=ctx\.workspace\|\|null;if\(ctx\.root\)root=ctx\.root;if\(typeof ctx\.reportError==='function'\)reportError=ctx\.reportError;\}/, 'AI Management takes i18n, workspace, root and reportError from ctx');
assert.match(ai, /\(i18n\|\|window\.PlannerI18n\)\?\.t\(s\)/, 'AI Management translates via ctx.i18n with a global fallback');
assert.match(ai, /\(workspace\|\|window\.PlannerWorkspace\)\?\.current\(\)==='ai'/, 'AI Management checks the workspace via ctx.workspace with a global fallback');
assert.match(ai, /const KEY='planner:ai-work-management:v1',SCHEMA=2/, 'AI Management storage key and schema are unchanged');
// All side effects (DOM listeners, load/render) happen inside init, not at script top level.
const beforeInit = ai.slice(0, ai.indexOf('function init(ctx){'));
assert.ok(!/^(root|window)\.addEventListener/m.test(beforeInit) && !/^load\(\);render\(\);/m.test(beforeInit), 'no listeners or rendering before init');

// Lifecycle L2: through the real registry, switching back to the ai workspace re-renders once; init adds no workspace listener.
await (async () => {
  let ws = 'plan';
  const winListeners = {};
  const host = { id: 'aiwm-app', innerHTML: '', hidden: false, textContent: '', addEventListener() {} };
  const document = { readyState: 'complete', querySelector: sel => (sel === '#aiwm-app' ? host : null), getElementById: id => (id === 'aiwm-app' ? host : null), addEventListener() {} };
  const window = { addEventListener: (type, fn) => { (winListeners[type] ||= []).push(fn); }, PlannerWorkspace: { current: () => ws } };
  const store = {};
  const localStorage = { getItem: k => store[k] ?? null, setItem: (k, v) => { store[k] = v; } };
  const sandbox = { window, document, localStorage, console, confirm: () => false, setTimeout, clearTimeout, Intl, Date, JSON };
  vm.runInNewContext(registrySource, sandbox);
  vm.runInNewContext(ai, sandbox);
  assert.equal(window.PlannerModules.list().find(m => m.id === 'ai-management').status, 'started');
  assert.equal(winListeners['planner-workspace-change'].length, 1, 'only the registry listens to workspace changes');
  const fire = next => { ws = next; winListeners['planner-workspace-change'].forEach(fn => fn()); };
  host.innerHTML = '';
  fire('language');
  assert.equal(host.innerHTML, '', 'switching to another workspace does not render AI Management');
  fire('ai');
  assert.ok(host.innerHTML.length > 0, 'switching back to ai re-renders through activate');
  assert.equal(window.PlannerModules.list().find(m => m.id === 'ai-management').active, true);
})();

// Rollout R1: AI Management reports storage failures through ctx.reportError (console.error only without ctx).
assert.match(ai, /catch\(e\)\{report\(e,'save'\);return false;\}/, 'AI Management reports save failures');
assert.match(ai, /catch\(e\)\{state=null;readOnly=true;report\(e,'load'\);\}/, 'AI Management reports load failures');
assert.match(ai, /catch\(e\)\{report\(e,'export'\);/, 'AI Management reports export failures');
assert.match(ai, /console\.error\('\[AI Work Management\] import failed',e\)/, 'an invalid import file is not reported (user error), it keeps console.error');
assert.equal((ai.replace(/^\/\/.*$/gm, '').match(/console\.error/g) || []).length, 2, 'only the legacy fallback and the import path still use console.error');
await (async () => {
  const fakeNode = () => ({ innerHTML: '', hidden: false, textContent: '', addEventListener() {} });
  const staticMount = fakeNode(), ctxRoot = fakeNode();
  const reported = [];
  const document = { getElementById: id => (id === 'aiwm-app' ? staticMount : null) };
  const window = { addEventListener() {}, PlannerModules: { register(d) { d.init({ i18n: null, workspace: null, root: ctxRoot, reportError: (e, action) => reported.push({ e, action }) }); } } };
  const localStorage = { getItem: () => '{not json', setItem() {} };
  vm.runInNewContext(ai, { window, document, localStorage, console: { error() { throw new Error('console.error must not be used with ctx'); } } });
  assert.equal(reported.length, 1, 'AI Management reports unreadable stored data once');
  assert.equal(reported[0].action, 'load', 'AI Management names the load step');
  assert.match(ctxRoot.innerHTML, /aiwm-error/, 'AI Management renders the read-only notice into ctx.root');
  assert.equal(staticMount.innerHTML, '', 'AI Management does not render into the id lookup when ctx.root is given');
})();

// Rollout R1: Language Learning uses ctx.root and reports storage failures through ctx.reportError.
assert.match(language, /if \(ctx\.root\) mountRoot = ctx\.root;\s*if \(typeof ctx\.reportError === 'function'\) reportError = ctx\.reportError;/, 'Language Learning takes root and reportError from ctx');
assert.match(language, /const rootEl = \(\) => mountRoot \|\| \$\(ROOT\);/, 'Language Learning keeps the id lookup only as the fallback');
assert.ok(!/\$\(ROOT\)(?!;)/.test(language.replace('const rootEl = () => mountRoot || $(ROOT);', '')), 'Language Learning finds its root only through rootEl()');
assert.match(language, /catch \(e\) \{ report\(e, 'save'\); toast\('保存失败：请检查浏览器存储空间。'\); return false; \}/, 'Language Learning reports save failures and keeps the toast');
assert.match(language, /catch \(e\) \{ readOnly = true; report\(e, 'load'\); return; \}/, 'Language Learning reports storage read failures');
assert.match(language, /report\(e, 'migrate'\);/, 'Language Learning reports migration write failures');
assert.match(language, /catch \(e\) \{ toast\(e\.message \|\| '导入失败'\); \}/, 'an invalid import file is not reported (user error)');
await (async () => {
  const fakeNode = () => ({ innerHTML: '', dataset: {}, addEventListener() {}, querySelector() { return null; }, contains() { return false; } });
  const ctxRoot = fakeNode();
  const header = fakeNode();
  const reported = [];
  const document = {
    documentElement: { dataset: { workspace: 'plan' } },
    head: { append() {} },
    querySelector: () => ({}),
    getElementById: id => (id === 'app-shell' ? { querySelector: () => header } : null),
    createElement: () => { throw new Error('Language Learning must not create a mount when ctx.root is given'); }
  };
  const window = { addEventListener() {}, PlannerModules: { register(d) { d.init({ workspace: { current: () => 'plan' }, root: ctxRoot, reportError: (e, action) => reported.push({ e, action }) }); } } };
  const localStorage = { getItem() { throw new Error('storage blocked'); }, setItem() {} };
  vm.runInNewContext(language, { window, document, localStorage, console });
  assert.match(ctxRoot.innerHTML, /id="lw-view"/, 'Language Learning renders into ctx.root');
  assert.equal(reported.length, 1, 'Language Learning reports a blocked storage read once');
  assert.equal(reported[0].action, 'load');
  assert.equal(reported[0].e.message, 'storage blocked');
})();

// Batch 5: Diary starts through the registry and uses ctx.i18n / ctx.auth.
const diary = fs.readFileSync('src/diary/diary.js', 'utf8');
assert.ok(html.indexOf('<script src="./src/diary/diary.js"></script>') > authIdx, 'Diary loads after the registry and auth context');
assert.match(diary, /PlannerModules\.register\(\{id:'diary'[^}]*mount:'#development-diary',init\}\)/, 'Diary registers through the registry');
assert.match(diary, /function init\(ctx\)\{if\(ctx\)\{i18n=ctx\.i18n\|\|null;authApi=ctx\.auth\|\|null;/, 'Diary takes i18n and auth from ctx');
assert.match(diary, /\(authApi\|\|window\.PlannerCompanyContext\)\?\.getAuth\?\.\(\)/, 'Diary reads auth via ctx.auth with the legacy global as fallback');
assert.match(diary, /\(i18n\|\|window\.PlannerI18n\)\?\.t\(s\)/, 'Diary translates via ctx.i18n');
for (const rpc of ['planner_diary_create', 'planner_diary_delete', 'planner_diary_list_day', 'planner_diary_list_week', 'planner_diary_search', 'planner_diary_update']) assert.ok(diary.includes("'" + rpc + "'"), 'Diary RPC unchanged: ' + rpc);
assert.ok(!/document\.addEventListener\('DOMContentLoaded',\(\)=>\{const b=/.test(diary), 'Diary no longer boots itself on DOMContentLoaded when the registry exists');

// ctx.auth reads through the overwritable alias at call time, so E2E stubs keep working.
{
  const window = {};
  const document = { readyState: 'complete', querySelector: () => ({ id: 'mount' }), addEventListener: () => {} };
  const console = { error: () => {} };
  window.PlannerAuth = Object.freeze({ getAuth: () => ({ username: 'real' }), isSignedIn: () => true });
  window.PlannerCompanyContext = Object.freeze({ getAuth: () => window.PlannerAuth.getAuth() });
  vm.runInNewContext(registrySource, { window, document, console });
  let ctx = null;
  window.PlannerModules.register({ id: 'auth-probe', mount: '#m', init: c => { ctx = c; } });
  assert.ok(Object.isFrozen(ctx.auth));
  assert.deepEqual(Object.keys(ctx.auth).sort(), ['getAuth', 'isSignedIn'], 'ctx.auth only offers getAuth and isSignedIn');
  assert.equal(ctx.auth.getAuth().username, 'real');
  window.PlannerCompanyContext = { getAuth: () => ({ username: 'e2e-stub' }) };
  assert.equal(ctx.auth.getAuth().username, 'e2e-stub', 'an overwritten alias is honoured at call time');
}

// Rollout R2: Diary uses ctx.root and reports cloud failures once, inside rpc(); "not signed in" is not reported.
assert.match(diary, /if\(ctx\.root\)mountRoot=ctx\.root;if\(typeof ctx\.reportError==='function'\)reportError=ctx\.reportError\}/, 'Diary takes root and reportError from ctx');
assert.match(diary, /const root=\(\)=>mountRoot\|\|document\.getElementById\('development-diary'\)/, 'Diary keeps the id lookup only as the fallback');
assert.match(diary, /catch\(e\)\{report\(e,name\);throw e\}/, 'Diary reports network failures with the RPC name');
assert.match(diary, /if\(!r\.ok\)\{const err=Error\([^;]*\);report\(err,name\);throw err\}/, 'Diary reports failed RPC responses with the RPC name');
assert.equal((diary.match(/report\(/g) || []).length, 4, 'Diary reports in rpc() (2), bad load data and empty save result only');
function r2Node() {
  const listeners = {};
  const node = {
    value: '', textContent: '', innerHTML: '', hidden: false, open: false, disabled: false, dataset: {}, options: [], elements: {},
    classList: { add() {}, remove() {}, toggle() {}, contains: () => false },
    listeners, addEventListener(type, fn) { (listeners[type] ||= []).push(fn); },
    setAttribute() {}, appendChild() {}, append() {}, replaceChildren() {}, focus() {},
    querySelector: () => r2Node(), querySelectorAll: () => [],
    showModal() { node.open = true; }, close() { node.open = false; }
  };
  return node;
}
await (async () => {
  const host = r2Node();
  let lookups = 0;
  const reported = [];
  let signedIn = true, response = null;
  const document = { getElementById: id => { if (id === 'development-diary') lookups++; return null; }, querySelectorAll: () => [], addEventListener() {}, body: { classList: { contains: () => false } } };
  const window = { addEventListener() {}, PlannerModules: { register(d) { d.init({ i18n: null, root: host, auth: { getAuth: () => (signedIn ? { username: 'u', password: 'p', url: 'https://example.test', key: 'k' } : null) }, reportError: (e, action) => reported.push({ e, action }) }); } } };
  const fetch = () => response();
  vm.runInNewContext(diary, { window, document, fetch, Intl, console });
  response = () => Promise.resolve({ ok: false, text: () => Promise.resolve('{"message":"server down"}') });
  await window.DevelopmentDiary.refresh();
  assert.equal(lookups, 0, 'Diary started through the registry does not look up its mount by id');
  assert.deepEqual(reported.map(r => [r.action, r.e.message]), [['planner_diary_list_week', 'server down']], 'a failed RPC is reported once with its name');
  response = () => Promise.reject(new Error('Failed to fetch'));
  await window.DevelopmentDiary.refresh();
  assert.deepEqual(reported.map(r => r.e.message), ['server down', 'Failed to fetch'], 'a network failure is reported once');
  signedIn = false;
  await window.DevelopmentDiary.refresh();
  assert.equal(reported.length, 2, '"not signed in" is a user state and is not reported');
})();

// Batch 6: Learning Meetings starts through the registry; its public API stays available at load time.
const meetings = fs.readFileSync('src/learning-meetings/learning-meetings.js', 'utf8');
assert.ok(html.indexOf('<script src="./src/learning-meetings/learning-meetings.js"></script>') > authIdx, 'Learning Meetings loads after the host scripts');
assert.match(meetings, /PlannerModules\.register\(\{ id: 'learning-meetings'[^}]*mount: '#learning-meetings-workspace', init \}\)/, 'Learning Meetings registers through the registry');
assert.match(meetings, /function init\(ctx\) \{\n\s+if \(ctx\) \{\n\s+i18n = ctx\.i18n \|\| null;/, 'Learning Meetings takes i18n from ctx');
assert.match(meetings, /const api = i18n \|\| window\.PlannerI18n;/, 'Learning Meetings reads the language via ctx.i18n with a global fallback');
assert.match(meetings, /const STORAGE_KEY = 'planner:learning_meetings';/, 'Learning Meetings storage key is unchanged');
const lmInit = meetings.indexOf('function init(ctx) {');
const lmApi = meetings.indexOf('window.PlannerLearningMeetings = Object.freeze({ toIcs, normalize, parseImport, aiPrompt, closeWorkspace });');
assert.ok(lmApi > lmInit && lmApi < meetings.indexOf("PlannerModules.register({ id: 'learning-meetings'"), 'public API is defined at load time, outside init and before registering');
assert.ok(!/^  (\$\(|window\.|document\.)\S*\.?addEventListener/m.test(meetings), 'no top-level listeners outside init');

// Rollout R3: Learning Meetings uses ctx.root as its workspace and reports storage failures through ctx.reportError.
assert.match(meetings, /if \(ctx\.root\) workspace = ctx\.root;\s*if \(typeof ctx\.reportError === 'function'\) reportError = ctx\.reportError;/, 'Learning Meetings takes root and reportError from ctx');
assert.match(meetings, /report\(e, 'load', '\[learning-meetings\] ' \+ message\);/, 'Learning Meetings reports load failures (console.warn only without ctx)');
assert.match(meetings, /catch \(e\) \{\s*report\(e, 'save'\);\s*setMessage\(T\('errSave'/, 'Learning Meetings reports save failures and keeps the message');
assert.equal((meetings.match(/report\(e, /g) || []).length, 2, 'only load and save are reported; invalid imports are user errors');
await (async () => {
  const staticWorkspace = { hidden: true };
  const ctxRoot = { hidden: true };
  const listeners = {};
  const reported = [];
  const warnings = [];
  const document = {
    title: '', body: { classList: { contains: () => false, add() {}, remove() {} } },
    getElementById: id => (id === 'learning-meetings-workspace' ? staticWorkspace : id === 'open-learning-meetings' ? { addEventListener: (type, fn) => { listeners[type] = fn; }, setAttribute() {} } : null),
    querySelector: () => null, querySelectorAll: () => []
  };
  const window = { addEventListener() {}, PlannerModules: { register(d) { d.init({ i18n: null, root: ctxRoot, reportError: (e, action) => reported.push({ e, action }) }); } } };
  const localStorage = { getItem: () => '{not json', setItem() {} };
  vm.runInNewContext(meetings, { window, document, localStorage, Intl, console: { warn: m => warnings.push(m) } });
  listeners.click();
  assert.equal(ctxRoot.hidden, false, 'Learning Meetings shows ctx.root');
  assert.equal(staticWorkspace.hidden, true, 'the id lookup is not used when ctx.root is given');
  assert.equal(reported.length, 1, 'unreadable stored meetings are reported once');
  assert.equal(reported[0].action, 'load');
  assert.equal(warnings.length, 0, 'with ctx the load failure does not also go to console.warn');
  window.PlannerLearningMeetings.closeWorkspace();
  assert.equal(ctxRoot.hidden, true, 'the public closeWorkspace() hides ctx.root');
})();

// Batch 7: Repository Management starts through the registry and uses ctx.i18n / ctx.auth.
const repo = fs.readFileSync('src/repository-management/repository-management.js', 'utf8');
assert.ok(html.indexOf('src="./src/repository-management/repository-management.js"') > authIdx, 'Repository Management loads after the host scripts');
assert.match(repo, /PlannerModules\.register\(\{id:'repository-management'[^}]*mount:'#repository-management-dialog',init\}\)/, 'Repository Management registers through the registry');
assert.match(repo, /function init\(ctx\)\{\nif\(ctx\)\{i18n=ctx\.i18n\|\|null;authApi=ctx\.auth\|\|null;/, 'Repository Management takes i18n and auth from ctx');
assert.match(repo, /const api=authApi\|\|window\.PlannerCompanyContext;return api&&api\.getAuth\?api\.getAuth\(\):null/, 'Repository Management reads auth via ctx.auth with the legacy global as fallback');
assert.match(repo, /const api=i18n\|\|window\.PlannerI18n,l=/, 'Repository Management reads the language via ctx.i18n');
assert.ok(repo.includes("const API='/repositories';") && repo.includes("'/functions/v1/company-api'+API"), 'Repository Management API is unchanged');
const repoInit = repo.indexOf('function init(ctx){');
assert.ok(!/^(\$\(|window\.|dialog\.|\[)[^\n]*addEventListener/m.test(repo.slice(0, repoInit)), 'no listeners before init');

// Rollout R2: Repository Management uses ctx.root and reports cloud failures once, inside cloudRequest().
assert.match(repo, /if\(ctx\.root\)dialog=ctx\.root;if\(typeof ctx\.reportError==='function'\)reportError=ctx\.reportError\}/, 'Repository Management takes root and reportError from ctx');
assert.match(repo, /catch\(e\)\{report\(e,'cloud-'\+method\.toLowerCase\(\)\);throw new Error\('云端连接失败，请检查网络后重试。'\)\}/, 'Repository Management reports network failures and keeps the message');
assert.match(repo, /catch\(error\)\{report\(error,'load'\);throw error\}/, 'Repository Management reports unreadable cloud data');
await (async () => {
  const nodes = {};
  const byId = id => (nodes[id] ||= r2Node());
  const ctxDialog = r2Node();
  const reported = [];
  let response = null;
  const document = { getElementById: byId, createElement: () => r2Node() };
  const window = { addEventListener() {}, confirm: () => true, PlannerModules: { register(d) { d.init({ i18n: null, root: ctxDialog, auth: { getAuth: () => ({ username: 'u', password: 'p', url: 'https://kopvznygsqsheibsjjvv.supabase.co', key: 'k' }) }, reportError: (e, action) => reported.push({ e, action }) }); } } };
  const fetch = () => response();
  vm.runInNewContext(repo, { window, document, fetch, TextEncoder, btoa, console });
  const open = async () => { for (const fn of byId('open-repository-management').listeners.click) await fn(); };
  response = () => Promise.reject(new Error('Failed to fetch'));
  await open();
  assert.equal(ctxDialog.open, true, 'Repository Management opens ctx.root');
  assert.equal(byId('repository-management-dialog').open, false, 'the id lookup is not used when ctx.root is given');
  assert.deepEqual(reported.map(r => [r.action, r.e.message]), [['cloud-get', 'Failed to fetch']], 'a network failure is reported once with the original error');
  assert.equal(byId('repository-status-message').textContent, '云端连接失败，请检查网络后重试。', 'the user still sees the same message');
  response = () => Promise.resolve({ ok: false, status: 401, json: () => Promise.resolve({ error: 'AUTHENTICATION_FAILED' }) });
  await open();
  assert.equal(reported.length, 1, 'AUTHENTICATION_FAILED is an account state and is not reported');
  response = () => Promise.resolve({ ok: false, status: 500, json: () => Promise.resolve({ error: 'INTERNAL' }) });
  await open();
  assert.deepEqual(reported.map(r => r.action), ['cloud-get', 'cloud-get'], 'a server error is reported once');
  response = () => Promise.resolve({ ok: true, json: () => Promise.resolve({ data: { repositories: [{ name: 'x', url: 'not a url' }] } }) });
  await open();
  assert.deepEqual(reported.map(r => r.action), ['cloud-get', 'cloud-get', 'load'], 'unreadable cloud data is reported as load');
})();

// Batch 8: Language Learning (type="module") starts through the registry on a static mount.
const headerEnd = html.indexOf('</header>', html.indexOf('id="shared-workspace-header"'));
const lwMount = html.indexOf('<section id="language-workspace-root" aria-label="外语学习区"></section>');
assert.ok(lwMount > headerEnd && lwMount < html.indexOf('id="top-secondary"'), 'static language mount sits right after the shared header, where init() used to create it');
assert.match(html, /<script type="module" src="\.\/src\/language-learning\/language-workspace\.js\?v=2\.1\.3"><\/script>/, 'language module cache-buster bumped to 2.1.3 (lifecycle L3; also covers the R1 and D4 changes)');
assert.match(language, /PlannerModules\.register\(\{ id: 'language-learning'[^}]*mount: '#' \+ ROOT, workspace: 'language', init, activate: \(\) => render\(\) \}\)/, 'Language Learning registers through the registry with an activate hook (lifecycle L3)');
assert.equal((language.match(/planner-workspace-change/g) || []).length, 1, 'Language Learning keeps a workspace listener only on the legacy path');
assert.match(language, /function legacyInit\(\) \{\n  init\(\);\n  window\.addEventListener\('planner-workspace-change'/, 'the legacy listener is added outside init');
assert.match(language, /function init\(ctx\) \{\n  if \(ctx\) \{\n    workspaceApi = ctx\.workspace \|\| null;/, 'Language Learning takes the workspace API from ctx');
assert.match(language, /\(workspaceApi \|\| window\.PlannerWorkspace\)\?\.current\?\.\(\)/, 'Language Learning checks the workspace via ctx.workspace with a global fallback');
assert.ok(language.includes("const KEY = 'personal-language-study-workspace:v1';") && language.includes("const WORKSPACE_VERSION = '2.1.0';"), 'Language Learning storage key and data version are unchanged');
assert.ok(language.includes("root.id = ROOT;"), 'init() still creates the mount if the host page lacks it');

// Batch 9: Agent starts through the registry; it keeps its own agent-api sign-in.
const agent = fs.readFileSync('src/agent/agent-workspace.js', 'utf8');
assert.ok(html.indexOf('src="./src/agent/agent-workspace.js"') > authIdx, 'Agent loads after the host scripts');
assert.match(agent, /PlannerModules\.register\(\{id:"agent"[^}]*mount:"#agent-workspace-dialog",init\}\)/, 'Agent registers through the registry');
assert.ok(agent.includes('const API="https://kopvznygsqsheibsjjvv.supabase.co/functions/v1/agent-api";'), 'Agent API is unchanged');
assert.ok(!/PlannerCompanyContext|PlannerAuth/.test(agent), 'Agent keeps its own credentials and does not read the planner sign-in');
const agentInit = agent.indexOf('function init(){');
assert.ok(agentInit > 0 && !/addEventListener/.test(agent.slice(0, agentInit)), 'no listeners before init');

// Batch 10a: Company is one module with a single entry that starts its three parts in an explicit order.
const companyModule = fs.readFileSync('src/company/company-module.js', 'utf8');
const companyParts = { website: 'src/company/company-website.js', business: 'src/company/company-business.js', records: 'src/company/company-records-workspace.js' };
assert.equal((html.match(/src="\.\/src\/company\/[^"]+\.js"/g) || []).join(','), 'src="./src/company/company-module.js"', 'index.html loads only the Company entry');
assert.ok(html.indexOf('<script type="module" src="./src/company/company-module.js"></script>') > authIdx, 'Company entry loads after the host scripts');
const cwMount = html.indexOf('<section id="company-workspace-root" class="cw-root" aria-label="个人公司网站"></section>');
assert.ok(cwMount > headerEnd && cwMount < lwMount, 'static Company mount sits right after the header and before the language mount (same order as when both were created at runtime)');
assert.match(companyModule, /PlannerModules\.register\(\{ id: 'company'[^}]*mount: '#company-workspace-root', workspace: 'company', init, activate \}\)/, 'Company registers through the registry with an activate hook (lifecycle L3)');
for (const part of ['website', 'business']) {
  const src = fs.readFileSync('src/company/company-' + part + '.js', 'utf8');
  assert.ok(!src.includes('planner-workspace-change'), 'company ' + part + ' no longer listens to workspace changes itself');
  assert.match(src, /export function activate\(\) \{ activate(Website|Business)\(\); \}/, 'company ' + part + ' exports activate');
}
// L3 behaviour: company-module with stub parts, through the real registry.
await (async () => {
  let ws = 'plan';
  const calls = [];
  const winListeners = {};
  const body = companyModule.replace(/^import .*$/gm, '');
  const document = { readyState: 'complete', querySelector: sel => (sel === '#company-workspace-root' ? {} : null), addEventListener() {} };
  const window = { addEventListener: (type, fn) => { (winListeners[type] ||= []).push(fn); }, PlannerWorkspace: { current: () => ws } };
  const stubs = { setContext: () => calls.push('setContext'), initWebsite: () => calls.push('init:website'), initBusiness: () => calls.push('init:business'), initRecords: () => calls.push('init:records'), activateWebsite: () => calls.push('activate:website'), activateBusiness: () => calls.push('activate:business') };
  const sandbox = { window, document, console, ...stubs };
  vm.runInNewContext(registrySource, sandbox);
  vm.runInNewContext(body, sandbox);
  assert.deepEqual(calls, ['setContext', 'init:website', 'init:business', 'init:records'], 'Company starts its parts in order, no activate at start');
  assert.equal(winListeners['planner-workspace-change'].length, 1, 'only the registry listens to workspace changes');
  const fire = next => { ws = next; winListeners['planner-workspace-change'].forEach(fn => fn()); };
  calls.length = 0; fire('company');
  assert.deepEqual(calls, ['activate:website', 'activate:business'], 'entering company activates website then business, once each');
  calls.length = 0; fire('company'); fire('ai');
  assert.deepEqual(calls, [], 'no activate without re-entry');
})();
const order = ['initWebsite(ctx);', 'initBusiness(ctx);', 'initRecords(ctx);'].map(x => companyModule.indexOf(x));
assert.ok(order[0] > 0 && order[0] < order[1] && order[1] < order[2], 'Company starts website -> business -> records');
for (const [name, file] of Object.entries(companyParts)) {
  const src = fs.readFileSync(file, 'utf8');
  assert.ok(companyModule.includes("from './" + file.split('/').pop() + "'"), 'company-module imports ' + name);
  assert.match(src, /\nexport function init\(ctx\) \{ start[A-Z][a-z]+\(ctx\); \}\n(\/\/[^\n]*\nexport function activate\(\) \{ activate[A-Z][a-z]+\(\); \}\n)?$/, name + ' exports init (and, since lifecycle L3, optionally activate) at the end');
  assert.ok(!/document\.readyState/.test(src), name + ' no longer boots itself');
  assert.ok(sw.includes("'./" + file + "'"), 'sw.js caches ' + file);
}
assert.ok(sw.includes("'./src/company/company-module.js'"), 'sw.js caches company-module.js');
const website = fs.readFileSync(companyParts.website, 'utf8');
assert.ok(website.includes("const existing=hostRoot();if(existing&&existing.childElementCount)return existing;") && website.includes("if(!existing)$('app-shell')?.querySelector('.top')?.insertAdjacentElement('afterend',root);"), 'website fills the static mount and still creates it when missing');
for (const g of ['window.CompanyWebsite=Object.freeze(', 'window.CompanyBusiness = Object.freeze(', 'window.CompanyRecords = Object.freeze(']) {
  assert.ok(Object.values(companyParts).some(f => fs.readFileSync(f, 'utf8').includes(g)), 'kept global: ' + g);
}

// Batch 10b: the Company parts read auth, i18n and workspace through company-context.js (ctx first, globals as fallback).
const companyContext = fs.readFileSync('src/company/company-context.js', 'utf8');
assert.ok(companyModule.indexOf('setContext(ctx);') > 0 && companyModule.indexOf('setContext(ctx);') < companyModule.indexOf('initWebsite(ctx);'), 'Company sets the context before starting its parts');
assert.ok(sw.includes("'./src/company/company-context.js'"), 'sw.js caches company-context.js');
for (const [name, file] of Object.entries(companyParts)) {
  const src = fs.readFileSync(file, 'utf8');
  assert.ok(src.includes("from './company-context.js';"), name + ' imports company-context.js');
  assert.ok(!/PlannerCompanyContext|PlannerI18n|dataset\.workspace/.test(src), name + ' no longer reads the host globals directly');
}
{
  const load = new URL('../src/company/company-context.js', import.meta.url).href;
  const saved = { window: globalThis.window, document: globalThis.document };
  const dataset = { workspace: 'company' };
  globalThis.window = { PlannerCompanyContext: { getAuth: () => ({ username: 'stub' }) }, PlannerI18n: { t: s => 'G:' + s } };
  globalThis.document = { documentElement: { dataset } };
  try {
    const c = await import(load + '?t=' + Date.now());
    assert.deepEqual(c.auth(), { username: 'stub' }, 'without ctx: auth falls back to PlannerCompanyContext');
    assert.equal(c.t('联系人：'), 'G:联系人：', 'without ctx: t falls back to PlannerI18n');
    assert.equal(c.isCompanyWorkspace(), true, 'without ctx: workspace falls back to data-workspace');
    c.setContext({ auth: { getAuth: () => ({ username: 'ctx' }) }, i18n: { t: s => 'C:' + s }, workspace: { current: () => 'plan' } });
    assert.deepEqual(c.auth(), { username: 'ctx' }, 'ctx.auth is preferred');
    assert.equal(c.t('x'), 'C:x', 'ctx.i18n is preferred');
    assert.equal(c.isCompanyWorkspace(), false, 'ctx.workspace is preferred');
    c.setContext({ auth: null, i18n: null, workspace: null });
    globalThis.window = {};
    assert.equal(c.auth(), null, 'no auth source returns null');
    assert.equal(c.t('x'), undefined, 'no i18n returns undefined so callers keep their fallback text');
  } finally { Object.assign(globalThis, saved); }
}
assert.ok(companyContext.includes('export function setContext(ctx)'), 'company-context exports setContext');

// Rollout R4: the Company parts find the mount through company-context root() and report cloud failures
// through reportError / reportApiError; user and account states (AUTHENTICATION_FAILED, VALIDATION_ERROR, ...) are not reported.
const business = fs.readFileSync(companyParts.business, 'utf8');
const records = fs.readFileSync(companyParts.records, 'utf8');
for (const [name, src] of [['website', website], ['business', business], ['records', records]]) {
  assert.ok(!src.includes("$('company-workspace-root')") && !src.includes('$(ROOT_ID)'), name + ' finds the mount only through company-context root()');
  assert.match(src, /import \{[^}]*root as hostRoot, reportError, reportApiError \} from '\.\/company-context\.js';/, name + ' imports root, reportError and reportApiError');
}
assert.match(website, /catch\(e\)\{reportError\(e,'website-'\+method\.toLowerCase\(\)\);throw new Error\('无法连接公司网站服务，请检查网络后重试。'\)\}/, 'website reports network failures and keeps the message');
assert.match(website, /reportApiError\(error,'website-'\+method\.toLowerCase\(\),code\);throw error\}/, 'website reports failed API responses by code');
assert.match(business, /catch \(e\) \{ reportError\(e, 'business-' \+ options\.method\.toLowerCase\(\)\); throw e; \}/, 'business reports network failures and rethrows the original error');
assert.match(business, /reportApiError\(error, 'business-' \+ options\.method\.toLowerCase\(\), payload\.error\); throw error;/, 'business reports failed API responses by code');
assert.match(records, /catch \(e\) \{ reportError\(e, 'records-' \+ method\.toLowerCase\(\)\); throw new Error\(t\('failed'\)\); \}/, 'records reports network failures');
assert.match(records, /reportApiError\(error, 'records-' \+ method\.toLowerCase\(\), code\); throw error;/, 'records reports failed API responses by code');
assert.match(records, /catch \(e\) \{ reportError\(e, 'records-upload'\); throw new Error\(t\('uploadFailed'\)\); \}/, 'records reports a failed file upload');
assert.match(records, /if \(response\.status !== 413\) reportError\(error, 'records-upload'\);/, 'a file that is too large is a user error and is not reported');
{
  const load = new URL('../src/company/company-context.js', import.meta.url).href;
  const saved = { window: globalThis.window, document: globalThis.document };
  const staticMount = { id: 'company-workspace-root' };
  globalThis.window = {};
  globalThis.document = { documentElement: { dataset: {} }, getElementById: id => (id === 'company-workspace-root' ? staticMount : null) };
  try {
    const c = await import(load + '?r4=' + Date.now());
    assert.equal(c.root(), staticMount, 'without ctx: root() falls back to the static mount');
    c.reportError(new Error('ignored'), 'x');
    const ctxRoot = { id: 'ctx' };
    const reported = [];
    c.setContext({ root: ctxRoot, reportError: (e, action) => reported.push([action, e.message]) });
    assert.equal(c.root(), ctxRoot, 'root() prefers ctx.root');
    c.reportError(new Error('offline'), 'business-get');
    c.reportApiError(new Error('db down'), 'records-get', 'DATABASE_UNAVAILABLE');
    c.reportApiError(new Error('busy'), 'website-get', 'RATE_LIMITED');
    for (const code of ['AUTHENTICATION_FAILED', 'VALIDATION_ERROR', 'RECORD_IN_USE_OR_INVALID_RELATION', 'FILE_TOO_LARGE', 'FILE_TYPE_NOT_ALLOWED', 'INVALID_TRANSACTION_AMOUNT']) {
      c.reportApiError(new Error(code), 'records-post', code);
    }
    c.reportApiError(new Error('unknown'), 'business-get', undefined);
    assert.deepEqual(reported, [['business-get', 'offline'], ['records-get', 'db down'], ['website-get', 'busy'], ['business-get', 'unknown']], 'service failures are reported; user and account states are not');
  } finally { Object.assign(globalThis, saved); }
}

// Batch 11a: Planner registers its existing boot block with startNow; timing and load order are unchanged.
const coreLines = core.split('\n');
const bootStart = coreLines.findIndex(l => l.trim() === 'function boot(){');
assert.ok(bootStart > 0, 'planner-core defines boot()');
assert.ok(coreLines[bootStart + 1].trimStart().startsWith('const loggerBootTrace='), 'boot starts with the logger init, as before');
assert.ok(coreLines[bootStart + 2].trimStart().startsWith('readCloudSettings();if(window.PlannerHealthCheck)'), 'boot keeps cloud settings and health check second');
assert.ok(coreLines[bootStart + 3].trimStart().startsWith("if(activeModule==='plan')expireRandomPlans();") && coreLines[bootStart + 3].includes("navigator.serviceWorker.register('./sw.js')"), 'boot ends with render, timers and SW registration');
assert.equal(coreLines[bootStart + 4].trim(), '}', 'boot block is exactly the original three lines');
assert.equal(coreLines[bootStart + 5].trim(), "if(window.PlannerModules)window.PlannerModules.register({id:'planner',name:'慢慢计划',owner:'项目所有者',mount:'#app-shell',startNow:true,init:startPlanner});else startPlanner();", 'Planner registers startPlanner with startNow on #app-shell (11b)');
assert.equal(coreLines[bootStart + 6].trim(), '})();', 'registration is the last statement of planner-core');
assert.equal((core.match(/(?<!function )\bboot\(/g) || []).length, 1, 'boot is called only from startPlanner (11b)');
assert.ok(html.includes('<script src="./src/planner/planner-core.js"></script>'), 'planner-core stays a plain synchronous script');
assert.ok(html.indexOf('id="app-shell"') < html.indexOf('src="./src/planner/planner-core.js"'), '#app-shell exists before planner-core runs');
assert.ok(html.indexOf('src="./module-registry.js"') < html.indexOf('src="./src/planner/planner-core.js"'), 'registry loads before planner-core');
assert.ok(registrySource.includes("if (d.startNow === true && document.querySelector(entry.mount)) start(entry);"), 'registry implements startNow');

// Batch 11b: the former top-level statements run from named functions, in the original order, before boot.
const PLANNER_CTX_LINE = "if(ctx&&ctx.root)plannerRoot=ctx.root;if(ctx&&typeof ctx.reportError==='function')reportError=ctx.reportError;";
const plannerSteps = ['bindEntryActions', 'bindModuleSwitchAndTheme', 'connectCloudConfig', 'bindCloudSyncButtons', 'restoreSortOrder', 'bindCategoryManagement', 'installActionTracing', 'bindPlanControls', 'bindCloudAccount', 'startReleaseAndVersionInfo', 'bindAutomationTests'];
assert.ok(core.includes('    function startPlanner(ctx){\n      ' + PLANNER_CTX_LINE + '\n      ' + plannerSteps.map(n => n + '();').join('') + '\n      boot(ctx);\n    }\n'), 'startPlanner keeps ctx first, then runs the steps in the original order, then boot');
// Planner rollout: ctx.root for #app-shell, ctx.reportError for local storage failures only (cloud failures stay on AppLogger 'Cloud').
assert.match(core, /let plannerRoot=null,reportError=null;\n    const report=\(error,step\)=>\{if\(reportError\)reportError\(error,step\)\};/, 'Planner keeps ctx.reportError behind a report() helper that does nothing without ctx');
assert.ok(core.includes("appShell=()=>plannerRoot||$('app-shell')") && core.includes('appShell().hidden=true;') && !/appShell\.hidden/.test(core), 'Planner reads #app-shell from ctx.root, the id lookup is only the fallback');
assert.equal((core.match(/report\(new Error\('Unrecognised local data: '\+(activeModule|module)\),'load'\)/g) || []).length, 2, 'unrecognised stored data is reported as load (load and loadModuleState)');
assert.equal((core.match(/report\((e|error),'load'\)/g) || []).length, 2, 'local storage read failures are reported as load');
assert.equal((core.match(/report\(e,'save'\)/g) || []).length, 1, 'local storage write failures are reported as save');
assert.equal((core.match(/\breport\(/g) || []).length, 6, 'Planner reports only these six storage failures');
for (const step of ['uploadCloudState', 'downloadCloudState', 'uploadAllCloudState', 'downloadAllCloudState']) assert.ok(core.includes("window.AppLogger.error('Cloud','" + step + "'"), step + ' keeps its single AppLogger report');
const stepBody = name => { const i = core.indexOf('    function ' + name + '(){\n'); assert.ok(i > 0, name + ' is defined'); return core.slice(i, core.indexOf('\n    }\n', i)); };
for (const [name, marker] of [
  ['bindEntryActions', "$('access-form')?.addEventListener('submit'"],
  ['bindModuleSwitchAndTheme', 'initTheme();'],
  ['connectCloudConfig', 'window.PlannerAuth.setConfigProvider(getCloudConfig);'],
  ['bindCloudSyncButtons', "$('sync-upload')?.addEventListener('click',uploadCloudState);"],
  ['restoreSortOrder', "$('sort-order').value=loadSortMode();"],
  ['bindCategoryManagement', "$('category-delete-confirm').addEventListener('click',confirmDeleteCategory);"],
  ['installActionTracing', 'setter(__plannerTraceWrap(name,original,resolveName))'],
  ['bindPlanControls', "$('notice-undo').addEventListener('click',undoLastAction);"],
  ['bindCloudAccount', "$('sync-logout').addEventListener('click'"],
  ['startReleaseAndVersionInfo', 'refreshRuntimeVersion();'],
  ['bindAutomationTests', "$('open-automation-tests').addEventListener('click'"]
]) {
  assert.ok(stepBody(name).includes(marker), name + ' contains ' + marker);
  assert.equal(core.split(marker).length, 2, marker + ' appears once');
}
assert.ok(core.indexOf('const __plannerTraceOriginals=') < core.indexOf('    function installActionTracing(){'), 'trace originals are captured before the tracing step is defined');

// A-004 (P-003 audit): whole download keeps local results/future/memo when the cloud snapshot lacks them.
{
  const plannerCore = fs.readFileSync('src/planner/planner-core.js', 'utf8');
  const src = plannerCore.match(/function keepLocalForMissingPartitions\(data,modules,meta,local,localMeta\)\{.*?return kept\}/)[0];
  const keep = vm.runInNewContext('(' + src + ')');
  const state = n => ({ plans: Array.from({ length: n }, (_, i) => ({ id: 'p' + i })) });
  const run = (data) => {
    const modules = { plan: state(1), work: state(1), language: state(1), organize: state(1), results: state(0), future: state(0), memo: state(0) };
    const meta = { modules: { plan: 'cloud-plan', results: undefined, future: undefined, memo: undefined } };
    const local = { results: state(3), future: state(2), memo: state(5) };
    const localMeta = { modules: { results: 'local-results', future: 'local-future', memo: 'local-memo' } };
    const kept = keep(data, modules, meta, local, localMeta);
    return { kept: [...kept], modules, meta };
  };
  const old = run({ work: {}, language: {}, organizer: {} });
  assert.deepEqual(old.kept, ['results', 'future', 'memo'], 'an old snapshot without the optional partitions keeps all three locally');
  assert.deepEqual([old.modules.results.plans.length, old.modules.future.plans.length, old.modules.memo.plans.length], [3, 2, 5], 'local data is kept, not replaced by empty states');
  assert.deepEqual([old.meta.modules.results, old.meta.modules.memo, old.meta.modules.plan], ['local-results', 'local-memo', 'cloud-plan'], 'kept modules keep their local sync time; others keep the cloud time');
  const partial = run({ results: { plans: [] }, future: { plans: [] } });
  assert.deepEqual(partial.kept, ['memo'], 'only missing partitions are kept');
  assert.equal(partial.modules.results.plans.length, 0, 'a partition present in the cloud (even empty) still overwrites local data');
  assert.deepEqual(run({ results: {}, future: {}, memo: {} }).kept, [], 'a complete snapshot keeps nothing locally');
  assert.match(plannerCore, /latestMeta=cloudSyncMeta\(data\),kept=keepLocalForMissingPartitions\(data,latestModules,latestMeta,localModuleSnapshot\(\),readLocalSyncMeta\(\)\);[^]*?persistWholeLocalSnapshot\(latestModules,latestMeta\)/, 'whole download applies the rule before writing local storage');
  assert.ok(plannerCore.includes("'」分区，这些模块保留了本机数据；其他模块已用云端数据覆盖。'"), 'the success message says which modules kept local data');
}

// Lifecycle L4: Weather and Stock refresh when the user returns to the plan workspace, keeping their cache TTL.
const weatherDaily = { time: Array.from({ length: 7 }, (_, i) => new Date(Date.now() + 9 * 36e5 + i * 864e5).toISOString().slice(0, 10)), weather_code: Array(7).fill(0) };
const l4Data = { weather: { data: [{ current: {}, daily: weatherDaily }, { current: {}, daily: weatherDaily }] }, stock: { stocks: [{ symbol: 'AAPL', days: [{ date: '2026-12-10', close: 1 }] }] } };
for (const [name, source, key, ttl, mount] of [['weather', weather, 'planner:weather-dashboard:v2', 600000, '#weather-dashboard'], ['stock', stock, 'planner:stock-dashboard:v1', 900000, '#stock-dashboard']]) {
  await (async () => {
    let ws = 'plan';
    const winListeners = {};
    const node = () => ({ dataset: {}, attrs: {}, className: '', textContent: '', innerHTML: '', disabled: false, hidden: false, children: [], style: {}, classList: { add() {}, remove() {}, toggle() {} }, append(...c) { this.children.push(...c); }, replaceChildren() { this.children = []; }, addEventListener() {}, setAttribute(k, v) { this.attrs[k] = v; }, querySelector() { return null; }, querySelectorAll() { return []; } });
    const parts = {};
    const host = node();
    host.querySelector = sel => (parts[sel] ||= node());
    host.querySelectorAll = () => [];
    const document = { readyState: 'complete', querySelector: sel => (sel === mount ? host : null), getElementById: () => null, createElement: () => node(), addEventListener() {} };
    const reported = [];
    const window = { addEventListener: (type, fn) => { (winListeners[type] ||= []).push(fn); }, PlannerWorkspace: { current: () => ws }, AppLogger: { error: (source, action) => reported.push(action) } };
    const store = { [key]: JSON.stringify({ ...l4Data[name], fetchedAt: Date.now() }) };
    const localStorage = { getItem: k => store[k] ?? null, setItem: (k, v) => { store[k] = v; } };
    let fetches = 0;
    const fetch = () => { fetches++; return Promise.reject(new Error('offline')); };
    const sandbox = { window, document, localStorage, fetch, AbortController, URLSearchParams, setTimeout, clearTimeout, Intl, console };
    vm.runInNewContext(registrySource, sandbox);
    vm.runInNewContext(source, sandbox);
    await new Promise(r => setTimeout(r, 0));
    const entry = () => window.PlannerModules.list().find(m => m.id === name);
    assert.equal(entry().status, 'started', name + ' starts through the registry');
    assert.equal(entry().workspace + '/' + entry().active, 'plan/true', name + ' starts active in plan');
    const fire = next => { ws = next; winListeners['planner-workspace-change'].forEach(fn => fn()); };
    assert.equal(fetches, 0, name + ': a fresh cache at start sends no request');
    const startFetches = fetches;
    fire('language');
    fire('plan');
    await new Promise(r => setTimeout(r, 0));
    assert.equal(fetches, startFetches, name + ': returning to plan with a fresh cache sends no request');
    store[key] = JSON.stringify({ ...l4Data[name], fetchedAt: Date.now() - ttl - 1000 });
    fire('ai');
    fire('plan');
    await new Promise(r => setTimeout(r, 0));
    assert.equal(fetches, startFetches + 1, name + ': returning to plan with an expired cache refreshes once');
    assert.deepEqual(reported, ['refresh'], name + ': the failed refresh is reported once as the refresh step');
    fire('plan');
    await new Promise(r => setTimeout(r, 0));
    assert.equal(fetches, startFetches + 1, name + ': staying in plan does not refresh again');
  })();
}

// Lifecycle L1: activate / deactivate on workspace re-entry (docs/modular-framework-lifecycle-design-2026-12-10.md §3).
{
  let ws = 'plan';
  const winListeners = {};
  const logged = [];
  const mounts = { '#a': { id: 'a' }, '#b': { id: 'b' }, '#c': { id: 'c' }, '#d': { id: 'd' } };
  const document = { readyState: 'complete', querySelector: sel => mounts[sel] || null, addEventListener() {} };
  const window = {
    addEventListener: (type, fn) => { (winListeners[type] ||= []).push(fn); },
    PlannerWorkspace: { current: () => ws },
    AppLogger: { error: (source, action, message) => logged.push({ source, action, message }) }
  };
  vm.runInNewContext(registrySource, { window, document, console });
  const api = window.PlannerModules;
  assert.equal((winListeners['planner-workspace-change'] || []).length, 1, 'the registry adds one workspace listener');
  const calls = [];
  let initCtx = null;
  api.register({ id: 'ai-mod', mount: '#a', workspace: 'ai', init: ctx => { initCtx = ctx; calls.push('init:ai'); }, activate: ctx => calls.push(['activate:ai', ctx === initCtx]), deactivate: () => calls.push('deactivate:ai') });
  api.register({ id: 'plan-mod', mount: '#b', workspace: 'plan', init: () => calls.push('init:plan'), activate: () => calls.push('activate:plan'), deactivate: () => calls.push('deactivate:plan') });
  api.register({ id: 'bad', mount: '#c', workspace: 'ai', init: () => {}, activate: () => { throw new Error('boom'); }, deactivate: () => Promise.reject(new Error('later')) });
  api.register({ id: 'dead', mount: '#d', workspace: 'ai', init: () => { throw new Error('init failed'); }, activate: () => calls.push('activate:dead') });
  api.register({ id: 'plain', mount: '#a', init: () => {} });
  assert.throws(() => api.register({ id: 'x1', mount: '#a', init() {}, workspace: 'other' }), /invalid workspace/);
  assert.throws(() => api.register({ id: 'x2', mount: '#a', init() {}, activate: 'no' }), /activate must be a function/);
  assert.deepEqual(JSON.parse(JSON.stringify(calls)), ['init:ai', 'init:plan'], 'no hooks at first start');
  const state = id => { const m = api.list().find(x => x.id === id); return m.workspace + '/' + m.active; };
  assert.equal(state('plan-mod'), 'plan/true', 'a module starting in its workspace is active');
  assert.equal(state('ai-mod'), 'ai/false');
  assert.equal(state('plain'), 'null/false', 'modules without workspace keep the old behaviour');
  const fire = next => { ws = next; winListeners['planner-workspace-change'].forEach(fn => fn()); };
  calls.length = 0; fire('ai');
  assert.deepEqual(JSON.parse(JSON.stringify(calls)), ['deactivate:plan', ['activate:ai', true]], 'leave first, then enter; hooks get the init ctx');
  calls.length = 0; fire('ai');
  assert.deepEqual(calls, [], 'an event without a real change calls nothing');
  calls.length = 0; fire('language');
  assert.deepEqual(calls, ['deactivate:ai']);
  calls.length = 0; fire('plan');
  assert.deepEqual(calls, ['activate:plan']);
  await new Promise(r => setTimeout(r, 0));
  const badLogs = logged.filter(l => l.source === 'Module:bad').map(l => l.action + ':' + l.message);
  assert.deepEqual(badLogs, ['activate:boom', 'deactivate:later'], 'hook errors are reported with the hook name');
  assert.equal(api.list().find(m => m.id === 'bad').status, 'started', 'a hook error does not mark the module failed');
  assert.ok(!calls.includes('activate:dead') && api.list().find(m => m.id === 'dead').active === false, 'failed modules get no hooks');
  delete window.PlannerWorkspace; calls.length = 0; fire('ai');
  assert.deepEqual(calls, [], 'no hooks without PlannerWorkspace');
}

// D4: Language Learning styles are a static <link> at the end of <head>, no longer injected by the module.
assert.ok(/<link rel="stylesheet" href="\.\/src\/language-learning\/language-workspace\.css" data-lw-style>\n<\/head>/.test(html), 'index.html loads the Language Learning stylesheet last in <head>, where the injected link used to go');
assert.ok(!/createElement\('link'\)/.test(language) && !language.includes('document.head.append'), 'Language Learning no longer injects its stylesheet');
assert.equal((html.match(/language-workspace\.css/g) || []).length, 1, 'the stylesheet is linked once');

// D3: sw.js APP_FILES must list every local file the page loads: <script src>/<link href> in index.html,
// the ES modules they import, and stylesheets that modules inject at runtime. A missing entry breaks offline use.
{
  const appFiles = new Set([...sw.match(/APP_FILES = \[([^\]]*)\]/)[1].matchAll(/'([^']+)'/g)].map(m => m[1]));
  const needed = new Set([...html.matchAll(/(?:src|href)="(\.\/[^"?#]+)/g)].map(m => m[1]).filter(p => fs.existsSync(p.slice(2))));
  const resolve = (from, rel) => './' + new URL(rel, 'file:///root/' + from.slice(2)).pathname.slice('/root/'.length);
  const walk = p => {
    if (!p.endsWith('.js')) return;
    const src = fs.readFileSync(p.slice(2), 'utf8');
    for (const m of src.matchAll(/(?:from |import\()'(\.\.?\/[^']+)'/g)) { const q = resolve(p, m[1]); if (!needed.has(q)) { needed.add(q); walk(q); } }
    for (const m of src.matchAll(/\.href = '(\.\/[^']+\.css)'/g)) needed.add(m[1]);
  };
  // Standalone sites opened in a new tab are not part of the app shell. They load their own
  // uncached assets, so caching only their HTML would give a broken offline page.
  for (const site of ['./99aiweb/index.html', './88WordGame/index.html']) {
    const refs = [...html.matchAll(/<[^>]*(?:src|href)="([^"?#]+)[^>]*>/g)].filter(m => m[1] === site).map(m => m[0]);
    assert.ok(refs.length && refs.every(tag => tag.startsWith('<a ') && tag.includes('target="_blank"')), site + ' is only a new-tab link');
    needed.delete(site);
  }
  [...needed].forEach(walk);
  const missing = [...needed].filter(p => !appFiles.has(p));
  assert.deepEqual(missing, [], 'sw.js APP_FILES caches every file the page loads');
  const stale = [...appFiles].filter(p => p !== './' && !fs.existsSync(p.slice(2)));
  assert.deepEqual(stale, [], 'every APP_FILES entry exists');
  assert.ok(needed.has('./src/company/company-context.js') && needed.has('./src/language-learning/language-workspace.css'), 'the check follows ES imports and runtime-injected stylesheets');
}

// Text that is already in the current language must stay as it is ("Refresh" used to turn back into "刷新").
{
  const document = { readyState: 'loading', nodeType: 9, documentElement: {}, addEventListener() {}, createTreeWalker: () => ({ nextNode: () => null }), querySelectorAll: () => [] };
  const window = { dispatchEvent() {} };
  const context = { window, document, Node: { TEXT_NODE: 3, ELEMENT_NODE: 1 }, NodeFilter: { SHOW_TEXT: 4 }, localStorage: { getItem: () => null, setItem() {} }, CustomEvent: class {} };
  vm.runInNewContext(fs.readFileSync('i18n.js', 'utf8'), context);
  const api = window.PlannerI18n;
  api.setLanguage('en');
  assert.deepEqual(['Refresh', 'Close', ' Cancel ', '刷新', '关闭'].map(api.t), ['Refresh', 'Close', ' Cancel ', 'Refresh', 'Close'], 'English text stays English and Chinese is translated');
  api.setLanguage('ja');
  assert.deepEqual(['更新', '優先度', '刷新'].map(api.t), ['更新', '優先度', '更新'], 'Japanese text stays Japanese and Chinese is translated');
  api.setLanguage('zh');
  assert.deepEqual(['Refresh', '更新', '刷新'].map(api.t), ['刷新', '刷新', '刷新'], 'Chinese still restores translated text');
}

console.log('Module registry validation passed for all registered modules (weather, stock, ai-management, diary, learning-meetings, repository-management, language-learning, agent, company, planner) and the host workspace/auth context.');
