// Opens a page of the rebuilt app in a frame and offers what a test needs to use it like a person.
import { createCloud } from './fake-cloud.js';

const MODULE_COUNT = 10;
export const wait = milliseconds => new Promise(resolve => setTimeout(resolve, milliseconds));

// Waits until `check` returns something, and fails with `what` when it never does.
export async function until(check, what = String(check), milliseconds = 5000) {
  const end = Date.now() + milliseconds;
  while (Date.now() < end) {
    const value = check();
    if (value) return value;
    await wait(20);
  }
  throw new Error('Waited in vain for: ' + what);
}

const ACCOUNT = { username: 'test-user', password: 'test-password' };
const CONFIG = { url: 'https://kopvznygsqsheibsjjvv.supabase.co', key: 'test-key' };

let frame = null;
export function closeApp() {
  frame?.remove();
  frame = null;
}

/**
 * Opens a page of the rebuilt code, for example 'project-hub.html'.
 * storage: localStorage before the start; nothing else is kept from earlier tests.
 * cloud:   from createCloud(), when the answers at start matter.
 * refuseSaving: gets a localStorage key, true makes saving it fail from the start, as with a full storage.
 * blockDatabase: true makes IndexedDB unusable, as in some private windows.
 */
export async function openPage(path, { storage = {}, cloud = createCloud(), width = 1200, refuseSaving = null, blockDatabase = false } = {}) {
  closeApp();
  localStorage.clear();
  Object.entries(storage).forEach(([key, value]) => localStorage.setItem(key, value));
  window.fakeCloud = cloud;
  window.refuseSaving = refuseSaving;
  window.blockDatabase = blockDatabase;
  frame = document.createElement('iframe');
  frame.style.cssText = 'height:900px;border:1px solid #999;width:' + width + 'px';
  frame.src = '../' + path + (path.includes('?') ? '&' : '?') + 'test';
  document.getElementById('app-frame').append(frame);
  await new Promise(resolve => { frame.onload = resolve; });

  return pageActions(frame.contentWindow, cloud);
}

// What a test can do with an open page.
function pageActions(page, cloud) {
  const app = {
    page, cloud, // the page stays the same when it reloads; its document does not
    get doc() { return page.document; },
    get errors() { return page.testing.errors; },
    questions: [],        // texts shown by confirm()
    answer: true,         // answer to confirm()
    $: selector => app.doc.querySelector(selector),
    $$: selector => [...app.doc.querySelectorAll(selector)],
    text: selector => (app.$(selector)?.textContent || '').replace(/\s+/g, ' ').trim(),
    visible: selector => Boolean(app.$(selector)?.offsetParent),
    async click(target) {
      const element = typeof target === 'string' ? app.$(target) : target;
      if (!element) throw new Error('Nothing to click: ' + target);
      element.click();
      await wait(80);
    },
    button: (selector, label) => [...(app.$(selector)?.querySelectorAll('button') || [])].find(button => button.textContent.includes(label)),
    async type(selector, value, event = 'input') {
      const field = app.$(selector);
      field.value = value;
      field.dispatchEvent(new page.Event(event, { bubbles: true }));
      await wait(20);
    },
    async submit(selector) {
      app.$(selector).requestSubmit();
      await wait(120);
    },
    async language(code) {
      page.PlannerI18n.setLanguage(code);
      await wait(80);
    },
    async chooseFile(input, name, content) {
      const files = new page.DataTransfer();
      files.items.add(new page.File([content], name));
      input.files = files.files;
      input.dispatchEvent(new page.Event('change', { bubbles: true }));
      await wait(120);
    },
    // Records downloads instead of saving files. Returns the list of file names.
    catchDownloads() {
      const names = [];
      page.HTMLAnchorElement.prototype.click = function () { names.push(this.download); };
      return names;
    }
  };
  page.confirm = question => { app.questions.push(question); return app.answer; };
  page.alert = message => app.questions.push(message);
  return app;
}

function modulesStarted(page) {
  const started = () => (page.PlannerModules?.list() || []).filter(module => module.status === 'started').length;
  return until(() => started() >= MODULE_COUNT, 'all modules to start', 15000);
}

// Signs in without the sign-in page; a second page and a change of the account need it too.
export function signIn({ page, $ }, username = ACCOUNT.username) {
  page.PlannerAuth.setConfigProvider(() => CONFIG);
  page.PlannerAuth.signIn({ ...ACCOUNT, username });
  $('#access-gate').hidden = true;
  $('#app-shell').hidden = false;
}

// Opens the planner with all its modules. signedIn: false stays on the entry page.
export async function openApp({ signedIn = true, ...options } = {}) {
  const app = await openPage('index.html', options);
  const { page } = app;
  await modulesStarted(page);
  app.signOut = async () => {
    page.PlannerAuth.signOut();
    page.PlannerAuth.announceSignedOut();
    await wait(80);
  };
  if (signedIn) signIn(app);
  await wait(120);
  return app;
}

// Opens the app a second time, next to the first and with the same storage.
// It is not signed in yet: call signIn() when needed. Call close() at the end.
export async function openAgain() {
  const second = document.createElement('iframe');
  second.style.cssText = 'height:900px;width:1200px';
  second.src = '../index.html?test';
  document.getElementById('app-frame').append(second);
  await new Promise(resolve => { second.onload = resolve; });
  const app = pageActions(second.contentWindow, window.fakeCloud);
  await modulesStarted(app.page);
  return Object.assign(app, { close: () => second.remove() });
}

// Every save of the page fails, as with a full storage. Returns a function that ends this.
export function stopSaving(app) {
  const { prototype } = app.page.Storage, original = prototype.setItem;
  prototype.setItem = () => { throw new Error('storage is full'); };
  return () => { prototype.setItem = original; };
}

// The page no longer hears that another page has saved, as when the user is faster than the message.
export const missStorageEvents = app => { app.page.testing.missStorageEvents = true; };

// Keeps downloads instead of saving files: [{ name, text }].
export function catchFiles(app) {
  const files = [], blobs = new Map();
  app.page.URL.createObjectURL = blob => { const url = 'blob:' + blobs.size; blobs.set(url, blob); return url; };
  app.page.HTMLAnchorElement.prototype.click = function () {
    const file = { name: this.download };
    files.push(file);
    blobs.get(this.href)?.text().then(text => { file.text = text; });
  };
  return files;
}
