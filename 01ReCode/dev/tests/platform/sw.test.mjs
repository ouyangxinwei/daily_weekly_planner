// Offline cache (sw.js): the list of files and what is answered online and offline.
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';

const DEV = new URL('../../', import.meta.url);
const ORIGIN = 'https://example.test';
const BASE = ORIGIN + '/app/01ReCode/dev/';
const read = path => readFileSync(new URL(path, DEV), 'utf8');
const listed = [...read('sw.js').match(/const APP_FILES = \[([\s\S]*?)\];/)[1].matchAll(/'([^']+)'/g)].map(match => match[1]);

// Runs sw.js with a network and a cache storage that live in memory.
function startWorker() {
  const listeners = {}, stores = new Map(), requests = [];
  const network = { down: false, status: 200 };
  const key = request => (typeof request === 'string' ? request : request.url);
  const bare = url => url.split('?')[0];
  const cacheOf = name => {
    if (!stores.has(name)) stores.set(name, new Map());
    const entries = stores.get(name);
    return {
      async addAll(list) { for (const request of list) entries.set(key(request), new Response('installed')); },
      async put(request, response) { entries.set(key(request), response); },
      async match(request, { ignoreSearch } = {}) {
        const found = ignoreSearch
          ? [...entries].find(([url]) => bare(url) === bare(key(request)))?.[1]
          : entries.get(key(request));
        return found?.clone();
      }
    };
  };
  const context = {
    URL, Response,
    Request: class { constructor(url) { this.url = String(url); } },
    caches: {
      open: async name => cacheOf(name),
      keys: async () => [...stores.keys()],
      delete: async name => stores.delete(name)
    },
    fetch: async url => {
      requests.push(url);
      if (network.down) throw new TypeError('offline');
      return new Response('from network', { status: network.status });
    },
    self: {
      location: new URL(BASE + 'sw.js'),
      addEventListener: (name, listener) => { listeners[name] = listener; },
      skipWaiting() {}, clients: { claim() {} }
    }
  };
  vm.runInNewContext(read('sw.js'), context);

  // Sends an event and waits for everything the worker does with it.
  async function send(name, request) {
    const waits = [];
    let answer;
    listeners[name]({ request, waitUntil: promise => waits.push(promise), respondWith: promise => { answer = promise; } });
    const response = await answer;
    await Promise.all(waits);
    return response;
  }
  const get = (path, fields) => send('fetch', { method: 'GET', mode: 'cors', url: new URL(path, BASE).href, ...fields });
  return { stores, requests, network, send, get };
}

test('every file of src/ is listed', () => {
  const files = readdirSync(new URL('src/', DEV), { recursive: true, withFileTypes: true })
    .filter(entry => entry.isFile() && !entry.name.endsWith('.md'))
    .map(entry => './' + (entry.parentPath + '/' + entry.name).slice(fileURLToPath(DEV).length).replaceAll('\\', '/'));
  assert.deepEqual(files.filter(file => !listed.includes(file)), []);
});

test('every listed file exists', () => {
  assert.deepEqual(listed.filter(file => !existsSync(new URL(file, DEV))), []);
});

test('the styles, scripts and icons of the pages are listed', () => {
  const used = ['index.html', 'project-hub.html']
    .flatMap(page => [...read(page).matchAll(/(?:href|src)="([^"#:]+\.(?:css|js|svg))"/g)].map(match => match[1]))
    .map(path => (path.startsWith('.') ? path : './' + path))
    // Paths of the finished site; in this folder the files are two levels up.
    .map(path => (path === './icon.svg' ? '../../icon.svg' : path));
  assert.deepEqual(used.filter(path => !listed.includes(path)), []);
});

test('installing saves the listed files', async () => {
  const worker = startWorker();
  await worker.send('install');
  const [saved] = worker.stores.values();
  assert.equal(saved.size, listed.length);
});

test('activating deletes only older caches of the rebuilt app', async () => {
  const worker = startWorker();
  for (const name of ['slowly-planner-recode-v0', 'daily-weekly-planner-v10', 'other']) worker.stores.set(name, new Map());
  await worker.send('install');
  await worker.send('activate');
  assert.deepEqual([...worker.stores.keys()].sort(), ['daily-weekly-planner-v10', 'other', 'slowly-planner-recode-v1']);
});

test('online the network answers, offline the newest saved answer', async () => {
  const worker = startWorker();
  await worker.send('install');
  assert.equal(await (await worker.get('src/platform/i18n.js')).text(), 'from network');
  worker.network.down = true;
  assert.equal(await (await worker.get('src/platform/i18n.js')).text(), 'from network');
  assert.equal(await (await worker.get('src/platform/logger.js')).text(), 'installed');
});

test('an error answer does not replace the saved file', async () => {
  const worker = startWorker();
  await worker.send('install');
  worker.network.status = 503;
  assert.equal((await worker.get('src/platform/i18n.js')).status, 503);
  worker.network.down = true;
  assert.equal(await (await worker.get('src/platform/i18n.js')).text(), 'installed');
});

test('offline a page with a query shows that page; a missing script stays missing', async () => {
  const worker = startWorker();
  await worker.send('install');
  worker.network.down = true;
  const page = { mode: 'navigate' };
  assert.equal(await (await worker.get('project-hub.html?from=app', page)).text(), 'installed');
  assert.equal(await (await worker.get('unknown.html', page)).text(), 'installed');
  assert.equal((await worker.get('unknown.js')).type, 'error');
});

test('cloud requests and writes are left to the browser', async () => {
  const worker = startWorker();
  assert.equal(await worker.get('https://project.supabase.co/rest/v1/rpc/planner_login'), undefined);
  assert.equal(await worker.send('fetch', { method: 'POST', url: BASE + 'index.html' }), undefined);
  assert.equal(worker.requests.length, 0);
});
