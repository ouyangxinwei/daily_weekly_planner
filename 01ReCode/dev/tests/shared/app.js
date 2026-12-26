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
 */
export async function openPage(path, { storage = {}, cloud = createCloud(), width = 1200, refuseSaving = null } = {}) {
  closeApp();
  localStorage.clear();
  Object.entries(storage).forEach(([key, value]) => localStorage.setItem(key, value));
  window.fakeCloud = cloud;
  window.refuseSaving = refuseSaving;
  frame = document.createElement('iframe');
  frame.style.cssText = 'height:900px;border:1px solid #999;width:' + width + 'px';
  frame.src = '../' + path + '?test';
  document.getElementById('app-frame').append(frame);
  await new Promise(resolve => { frame.onload = resolve; });

  const page = frame.contentWindow; // stays the same when the page reloads; its document does not
  const app = {
    page, cloud,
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

// Opens the planner with all its modules. signedIn: false stays on the entry page.
export async function openApp({ signedIn = true, ...options } = {}) {
  const app = await openPage('index.html', options);
  const { page } = app;
  const started = () => (page.PlannerModules?.list() || []).filter(module => module.status === 'started').length;
  await until(() => started() >= MODULE_COUNT, 'all modules to start', 15000);
  app.signOut = async () => {
    page.PlannerAuth.signOut();
    page.PlannerAuth.announceSignedOut();
    await wait(80);
  };
  if (signedIn) {
    page.PlannerAuth.setConfigProvider(() => CONFIG);
    page.PlannerAuth.signIn(ACCOUNT);
    app.$('#access-gate').hidden = true;
    app.$('#app-shell').hidden = false;
  }
  await wait(120);
  return app;
}
