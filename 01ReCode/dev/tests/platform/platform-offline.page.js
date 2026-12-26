// The offline cache in a real browser. What it answers is checked by sw.test.mjs.
import { until } from '../shared/app.js';
import { check, equal } from '../shared/check.js';

const PREFIX = 'slowly-planner-recode-';

export const tests = {
  async '离线缓存能安装：清单中的文件全部保存'() {
    // A narrow scope, so the worker does not take over the pages of the other tests.
    const registration = await navigator.serviceWorker.register('../sw.js', { scope: '../offline-test/' });
    try {
      const worker = registration.installing || registration.waiting || registration.active;
      await until(() => ['activated', 'redundant'].includes(worker.state), 'the installation', 20000);
      equal(worker.state, 'activated', 'installed');
      const name = (await caches.keys()).find(key => key.startsWith(PREFIX));
      const saved = (await (await caches.open(name)).keys()).map(request => new URL(request.url).pathname);
      const source = await (await fetch('../sw.js')).text();
      const listed = [...source.match(/const APP_FILES = \[([\s\S]*?)\];/)[1].matchAll(/'([^']+)'/g)];
      equal(saved.length, listed.length, 'all files are saved');
      check(saved.some(path => path.endsWith('/icon.svg')), 'also the files outside the folder', saved);
    } finally {
      await registration.unregister();
      for (const key of await caches.keys()) if (key.startsWith(PREFIX)) await caches.delete(key);
    }
  }
};
