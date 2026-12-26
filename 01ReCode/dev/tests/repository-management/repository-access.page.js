// Reading the list, closing the page and changing the account. Run as a part of repository-management.page.js.
import { openApp, wait } from '../shared/app.js';
import { check, contains, equal, noErrors } from '../shared/check.js';
import { json, offline } from '../shared/fake-cloud.js';
import {
  add, answerWith, changeAccount, createRepositoryCloud, DIALOG, EDITOR, failure, file, fillIn, filter, importFile, isShown, message, names, notJson,
  OPEN, openRepositories, optionTexts, OTHER_USER, PREVIEW, remove, reopen, repo, requests, ROUTE, save, saved, savedNames, search, statistics,
  typed, USER
} from './repository-helpers.js';

const CHANGES = ['#repository-add', '#repository-import', '#repository-export', '#repository-clear'];

// Tries everything that could write to the cloud or download the list.
async function nothingCanBeChanged(app, when) {
  const downloads = app.catchDownloads();
  equal(CHANGES.filter(button => !app.$(button).disabled), [], when + ': buttons that can be used');
  for (const button of CHANGES) await app.click(button);
  check(!isShown(app, EDITOR), when + ': the editor stays closed');
  await importFile(app, file([repo('FILE')]));
  check(!isShown(app, PREVIEW), when + ': no import preview');
  await fillIn(app, { name: 'NEW', url: 'https://github.com/test/NEW' });
  await save(app);
  equal([requests(app, 'PUT').length, downloads], [0, []], when + ': written and downloaded');
}

export const tests = {
  async '读取中不能新增、导入、导出、清空和保存；读取完成后可以'() {
    const cloud = createRepositoryCloud({ [USER]: [repo('A')] });
    const reading = cloud.hold(ROUTE, 'GET');
    const app = await openRepositories(cloud);
    contains(message(app), '正在读取', 'the page says that it is reading');
    await nothingCanBeChanged(app, 'reading');
    reading.release();
    await wait(80);
    equal([names(app), CHANGES.filter(button => app.$(button).disabled), message(app)], [['A'], [], ''], 'list, buttons and message');
    noErrors(app);
  },
  async '读取失败或回应无法识别时说明原因，不能修改，云端清单不变；再次打开可以恢复'() {
    const list = [repo('A')];
    const app = await openRepositories(list);
    const cases = [
      [offline, '云端连接失败'], [() => failure('AUTHENTICATION_FAILED', 401), '账号验证失败'], [() => failure('RATE_LIMITED', 429), '请求过于频繁'],
      [() => failure('DATABASE_UNAVAILABLE', 503), 'DATABASE_UNAVAILABLE'], [notJson, '无法识别'], [() => json([]), '无法识别'], [() => json({}), '无法识别'],
      [() => json({ data: {} }), '无法识别'], [() => json({ data: { repositories: 'x' } }), '无法识别'],
      [() => json({ data: { repositories: [repo('A'), { name: 'broken' }] } }), '无法识别'],
      [() => json({ data: { repositories: [repo('A'), repo('A')] } }), '无法识别']
    ];
    for (const [answer, reason] of cases) {
      const stop = answerWith(app.cloud, 'GET', answer);
      await reopen(app);
      contains(message(app), reason, 'reason');
      equal(names(app), [], reason + ': no list');
      check(!app.text(DIALOG).includes('暂无仓库数据'), reason + ': does not say that the list is empty');
      await nothingCanBeChanged(app, reason);
      stop();
    }
    equal(saved(app), list, 'cloud');
    await reopen(app);
    equal([names(app), message(app)], [['A'], ''], 'usable again');
    noErrors(app);
  },
  async '云端从未保存过（返回 null）：显示空清单，可以新增'() {
    const app = await openRepositories(undefined);
    contains(app.text('#repository-list'), '暂无仓库数据', 'empty list');
    check(app.$('#repository-clear').disabled, 'nothing to clear');
    await add(app, { name: 'FIRST', url: 'https://github.com/test/first' });
    equal(savedNames(app), ['FIRST'], 'saved');
  },
  async '未登录时说明原因，不发送请求，也不能修改'() {
    const app = await openApp({ signedIn: false, cloud: createRepositoryCloud() });
    await app.click(OPEN);
    contains(message(app), '请先', 'reason');
    await nothingCanBeChanged(app, 'signed out');
    equal(requests(app).length, 0, 'requests');
  },
  async '上次的保存一直没有完成：再次打开可以查看清单，但不能修改，避免互相覆盖'() {
    const app = await openRepositories([repo('A'), repo('B')]);
    const saving = app.cloud.hold(ROUTE, 'PUT');
    await remove(app, 'A');
    await reopen(app);
    equal(names(app), ['A', 'B'], 'the list can be read');
    contains(message(app), '还没有完成', 'explained');
    check(app.$('#repository-add').disabled && !app.$('#repository-export').disabled, 'export only');
    await remove(app, 'B');
    saving.release();
    await wait(150);
    equal([names(app), message(app)], [['B'], ''], 'read again when it is finished');
    check(!app.$('#repository-add').disabled, 'usable again');
  },

  // ---------- Closing and opening ----------
  async '关闭后再打开：表单、预览、搜索和筛选都不保留，并重新读取云端'() {
    const app = await openRepositories([repo('A', { category: 'C1', tags: ['T1'] }), repo('B')]);
    await search(app, 'A');
    await filter(app, 'category', 'C1');
    await filter(app, 'tag', 'T1');
    await filter(app, 'status', '待整理');
    await app.click('#repository-add');
    await fillIn(app, { name: 'TYPED' });
    app.cloud.lists[USER] = [...saved(app), repo('LATER')];
    await reopen(app);
    equal([names(app), typed(app, 'search'), isShown(app, EDITOR)], [['A', 'B', 'LATER'], '', false], 'after the editor');
    await importFile(app, file([repo('FILE')]));
    check(isShown(app, PREVIEW), 'preview');
    await reopen(app);
    check(!isShown(app, PREVIEW), 'the preview is closed');
    await app.click('#repository-add');
    equal(typed(app, 'name'), '', 'empty form');
    noErrors(app);
  },
  async '关闭后，页面中不再留有清单、统计、筛选选项和填写的内容'() {
    const app = await openRepositories([repo('SECRET', { category: 'SECRET-C', tags: ['SECRET-T'] })]);
    for (const close of ['#repository-close', '#admin-subworkspace-back']) {
      await search(app, 'SECRET');
      await app.click('#repository-add');
      await fillIn(app, { notes: 'SECRET-N' });
      await app.click(close);
      const values = app.$$(DIALOG + ' input, ' + DIALOG + ' textarea').map(field => field.value).join();
      check(!(app.$(DIALOG).textContent + values).includes('SECRET'), 'nothing is left after ' + close, app.text(DIALOG));
      await app.click(OPEN);
    }
  },
  async '读取期间关闭再打开：较早的回应不会覆盖后来的清单'() {
    const cloud = createRepositoryCloud({ [USER]: [repo('NEW')] });
    let answerOld;
    const old = new Promise(resolve => { answerOld = () => resolve(json({ data: { repositories: [repo('OLD')] } })); });
    let first = true;
    cloud.on(ROUTE, () => { if (!first) return undefined; first = false; return old; });
    const app = await openRepositories(cloud);
    await reopen(app);
    answerOld();
    await wait(80);
    equal(names(app), ['NEW'], 'list');
  },
  async '保存期间关闭窗口：仍会保存；再次打开时能看到，不出现上次的提示'() {
    const app = await openRepositories([repo('A')]);
    const saving = app.cloud.hold(ROUTE, 'PUT');
    await add(app, { name: 'B', url: 'https://github.com/test/B' });
    await saving.reached;
    await reopen(app);
    saving.release();
    await wait(150);
    equal([names(app), savedNames(app), message(app)], [['A', 'B'], ['A', 'B'], ''], 'list, cloud and message');
    noErrors(app);
  },

  // ---------- Accounts ----------
  async '登出时关闭窗口，清除前一个账号的内容'() {
    const app = await openRepositories([repo('SECRET', { category: 'SECRET-C' })]);
    await app.signOut();
    check(!app.$(DIALOG).open, 'the window is closed');
    check(!app.$(DIALOG).textContent.includes('SECRET'), 'nothing is left');
    noErrors(app);
  },
  async '切换账号：只显示新账号的清单、统计和筛选选项；新增只写进新账号'() {
    const app = await openRepositories(createRepositoryCloud({ [USER]: [repo('MINE', { category: 'C-MINE' })], [OTHER_USER]: [] }));
    await changeAccount(app, OTHER_USER);
    const reading = app.cloud.hold(ROUTE, 'GET');
    await app.click(OPEN);
    check(!app.$(DIALOG).textContent.includes('MINE'), 'nothing of the first account while reading', app.text(DIALOG));
    reading.release();
    await wait(80);
    equal([names(app), statistics(app)[0], optionTexts(app, '#repository-category-filter')], [[], 0, ['全部分类']], 'page');
    await add(app, { name: 'YOURS', url: 'https://github.com/test/YOURS' });
    equal([savedNames(app), savedNames(app, OTHER_USER)], [['MINE'], ['YOURS']], 'cloud');
  },
  async '前一个账号的读取结果迟到：不显示，也不会写进新账号'() {
    const cloud = createRepositoryCloud({ [USER]: [repo('MINE')], [OTHER_USER]: [repo('YOURS')] });
    const reading = cloud.hold(ROUTE, 'GET');
    const app = await openRepositories(cloud);
    await changeAccount(app, OTHER_USER);
    await app.click(OPEN);
    reading.release();
    await wait(80);
    equal(names(app), ['YOURS'], 'list');
    await add(app, { name: 'NEW', url: 'https://github.com/test/NEW' });
    equal([savedNames(app), savedNames(app, OTHER_USER)], [['MINE'], ['YOURS', 'NEW']], 'cloud');
  },
  async '保存到一半时切换账号：不会写进新账号，新账号看不到“已保存”'() {
    for (const method of ['GET', 'PUT']) {
      const app = await openRepositories(createRepositoryCloud({ [USER]: [repo('MINE')], [OTHER_USER]: [repo('YOURS')] }));
      const waiting = app.cloud.hold(ROUTE, method);
      await add(app, { name: 'NEW', url: 'https://github.com/test/NEW' });
      await changeAccount(app, OTHER_USER);
      await app.click(OPEN);
      waiting.release();
      await wait(150);
      equal([names(app), savedNames(app, OTHER_USER), message(app)], [['YOURS'], ['YOURS'], ''], 'the second account, held: ' + method);
      check(!app.$('#repository-add').disabled, 'usable');
      noErrors(app);
    }
  }
};
