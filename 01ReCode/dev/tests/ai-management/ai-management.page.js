import { openApp, wait } from '../shared/app.js';
import { check, equal, noErrors } from '../shared/check.js';

const KEY = 'planner:ai-work-management:v1';
const EXPORT = '[data-ai="export-json"]';

async function openTools(storage) {
  const app = await openApp({ storage });
  await app.click('#workspace-ai');
  return app;
}

export const tests = {
  async '数据损坏时保持原文；其他页面修复后可以继续使用'() {
    await openTools();
    const good = localStorage.getItem(KEY);
    const app = await openTools({ [KEY]: '{broken' });
    equal(localStorage.getItem(KEY), '{broken', 'the original is kept');
    check(!app.$(EXPORT), 'only recovery is offered while the data is unreadable');
    localStorage.setItem(KEY, good);
    app.page.dispatchEvent(new app.page.StorageEvent('storage', { key: KEY, newValue: good }));
    await wait(50);
    const downloads = app.catchDownloads();
    await app.click(EXPORT);
    equal(downloads.length, 1, 'usable again');
    noErrors(app);
  }
};
