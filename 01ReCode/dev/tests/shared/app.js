// Opens the rebuilt app in a frame and offers what a test needs to use it like a person.
import { createCloud } from './fake-cloud.js';

const APP_PAGE = '../index.html?test';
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
 * storage: localStorage before the start; nothing else is kept from earlier tests.
 * cloud:   from createCloud(), when the answers at start matter.
 * signedIn: false stays on the entry page.
 */
export async function openApp({ storage = {}, cloud = createCloud(), signedIn = true, width = 1200 } = {}) {
  closeApp();
  localStorage.clear();
  Object.entries(storage).forEach(([key, value]) => localStorage.setItem(key, value));
  window.fakeCloud = cloud;
  frame = document.createElement('iframe');
  frame.style.cssText = 'height:900px;border:1px solid #999;width:' + width + 'px';
  frame.src = APP_PAGE;
  document.getElementById('app-frame').append(frame);
  await new Promise(resolve => { frame.onload = resolve; });

  const page = frame.contentWindow, doc = page.document;
  const started = () => (page.PlannerModules?.list() || []).filter(module => module.status === 'started').length;
  await until(() => started() >= MODULE_COUNT, 'all modules to start', 15000);

  const app = {
    page, cloud, doc,
    errors: page.testing.errors,
    questions: [],        // texts shown by confirm()
    answer: true,         // answer to confirm()
    $: selector => doc.querySelector(selector),
    $$: selector => [...doc.querySelectorAll(selector)],
    text: selector => (doc.querySelector(selector)?.textContent || '').replace(/\s+/g, ' ').trim(),
    visible: selector => Boolean(doc.querySelector(selector)?.offsetParent),
    async click(target) {
      const element = typeof target === 'string' ? doc.querySelector(target) : target;
      if (!element) throw new Error('Nothing to click: ' + target);
      element.click();
      await wait(80);
    },
    button: (selector, label) => [...(doc.querySelector(selector)?.querySelectorAll('button') || [])].find(button => button.textContent.includes(label)),
    async type(selector, value, event = 'input') {
      const field = doc.querySelector(selector);
      field.value = value;
      field.dispatchEvent(new page.Event(event, { bubbles: true }));
      await wait(20);
    },
    async submit(selector) {
      doc.querySelector(selector).requestSubmit();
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
    },
    async signOut() {
      page.PlannerAuth.signOut();
      page.PlannerAuth.announceSignedOut();
      await wait(80);
    }
  };
  page.confirm = question => { app.questions.push(question); return app.answer; };
  page.alert = message => app.questions.push(message);
  if (signedIn) {
    page.PlannerAuth.setConfigProvider(() => CONFIG);
    page.PlannerAuth.signIn(ACCOUNT);
    app.$('#access-gate').hidden = true;
    app.$('#app-shell').hidden = false;
  }
  await wait(120);
  return app;
}
