// Upgrade from version 1, damaged data, export, import and two open pages. Run as a part of language-learning.page.js.
import { wait } from '../shared/app.js';
import { check, contains, equal, noErrors } from '../shared/check.js';
import { day } from '../shared/data.js';
import {
  backup, BACKUP_KEY, card, catchFiles, fillIn, importFile, item, KEY, note, openItem, openLanguage, openSecondPage, press, record, ROOT,
  saved, savedItem, showTab, stopSaving, titles, toast, workspace
} from './language-helpers.js';

const stored = () => localStorage.getItem(KEY);
const SETTINGS = { settings: { activeTab: 'settings' } };
const alertText = app => app.text(ROOT + ' .lw-alert');

// Version 1 had other states, a result for each record and no time of the last study.
const versionOne = () => JSON.stringify({
  schemaVersion: 1,
  items: [['A', 'new'], ['B', 'mistake'], ['C', 'mastered']].map(([title, status]) => {
    const { lastStudiedAt, ...old } = item(title, { status, prompt: 'P', language: '法语', extra: 'keep' });
    return old;
  }),
  records: [
    { id: 'r1', itemId: 'id-B', title: 'B', language: '法语', result: 'mastered', at: '2026-11-01T00:00:00.000Z' },
    { id: 'r2', itemId: 'id-B', title: 'B', language: '法语', result: 'mistake', at: '2026-11-02T00:00:00.000Z' }
  ],
  settings: { activeTab: 'content' }
}, null, 1);

export const tests = {
  async '版本 1 升级：先保存原文，状态、记录和其他内容都保留'() {
    const raw = versionOne();
    const app = await openLanguage(raw);
    equal(localStorage.getItem(BACKUP_KEY), raw, 'the exact original is kept');
    const data = saved(), old = JSON.parse(raw);
    equal(data.schemaVersion, 2, 'version');
    equal(data.items.map(entry => [entry.title, entry.status, entry.lastStudiedAt]), [['A', 'not_started', null], ['B', 'review', '2026-11-02T00:00:00.000Z'], ['C', 'mastered', null]], 'states');
    data.items.forEach((entry, index) => equal(entry, { ...entry, ...old.items[index], status: entry.status }, 'everything else'));
    equal(data.records.map(entry => [entry.id, entry.action, entry.status, entry.type, entry.result]), [['r1', 'master', 'mastered', 'vocabulary', 'mastered'], ['r2', 'review', 'review', 'vocabulary', 'mistake']], 'records');
    equal(titles(app), ['B', 'C', 'A'], 'shown');
    await showTab(app, 'settings');
    contains(app.text(ROOT), '已保存 V1 原始数据', 'the page says so');
    noErrors(app);
  },
  async '版本 1 升级：已有的升级前备份不被覆盖'() {
    const app = await openLanguage(versionOne(), { storage: { [BACKUP_KEY]: 'FIRST' } });
    equal([localStorage.getItem(BACKUP_KEY), saved().schemaVersion], ['FIRST', 2], 'first backup');
    noErrors(app);
  },
  async '版本 1 升级：存储空间不足时原数据不变，只读打开并可导出'() {
    const raw = versionOne();
    await openLanguage(raw, { refuseSaving: key => key === BACKUP_KEY });
    equal([stored() === raw, localStorage.getItem(BACKUP_KEY)], [true, null], 'without a backup nothing is upgraded');
    const app = await openLanguage(raw, { refuseSaving: key => key === KEY });
    equal([stored() === raw, localStorage.getItem(BACKUP_KEY) === raw], [true, true], 'the upgrade itself fails');
    contains(alertText(app), '只读', 'message');
    equal(titles(app).length, 3, 'still shown');
    await openItem(app, 'A');
    await press(app, '.lw-detail', '我已掌握');
    contains(toast(app), '只读', 'studying is refused');
    check(stored() === raw, 'still unchanged');
    const files = catchFiles(app);
    await showTab(app, 'settings');
    await press(app, ROOT, '导出 JSON');
    await wait(50);
    equal(JSON.parse(files[0].text).items.map(entry => entry.title), ['A', 'B', 'C'], 'export');
  },
  async '无法识别的数据：只读打开，任何操作都不改动，可导出原文'() {
    const damaged = [
      '{broken', '[]', JSON.stringify({ ...workspace([item('A')]), schemaVersion: 3 }), JSON.stringify(workspace([item('A'), { title: 'no id' }]))
    ];
    for (const raw of damaged) {
      const app = await openLanguage(raw);
      contains(alertText(app), '只读', 'message');
      for (const tab of ['home', 'content', 'toeic', 'practice', 'mistakes', 'records', 'settings']) await showTab(app, tab);
      await press(app, '.lw-heading', '新增学习内容');
      equal([app.$('#lw-editor').open, stored()], [false, raw], 'nothing can be added');
      const files = catchFiles(app);
      await press(app, ROOT, '导出 JSON');
      await wait(50);
      equal(files[0].text, raw, 'the exact original is exported');
      noErrors(app);
    }
  },
  async '导入备份恢复损坏的数据时，先自动下载原文'() {
    const app = await openLanguage('{broken');
    const files = catchFiles(app);
    await showTab(app, 'settings');
    app.answer = false;
    await importFile(app, backup([item('A')]));
    equal([files, stored()], [[], '{broken'], 'nothing happens when the answer is no');
    app.answer = true;
    await importFile(app, backup([item('A')]));
    equal(files.map(file => file.text), ['{broken'], 'the original is downloaded');
    equal([titles(app), alertText(app), savedItem('A')?.id], [['A'], '', 'id-A'], 'restored');
    await openItem(app, 'A');
    equal(savedItem('A').status, 'learning', 'can be used again');
  },
  async '导出后再导入，数据完全相同'() {
    const data = workspace([item('A', { status: 'review', extra: { keep: [1] } }), item('B', { exam: { set: 6, test: 1, part: 1, number: 1 } })], {
      records: [record('A')], notes: [note('N', 'A')], settings: { activeTab: 'settings', toeic: { picks: { 'id-B': 'C' } } }
    });
    const app = await openLanguage(data);
    const files = catchFiles(app);
    await press(app, ROOT, '导出 JSON');
    await wait(50);
    equal(files[0].name, 'language-study-backup-' + day() + '.json', 'file name');
    contains(files[0].text, '"moduleType": "language-workspace"', 'kind of the file');
    const other = await openLanguage(workspace([item('OLD')], SETTINGS));
    await importFile(other, files[0].text);
    contains(other.questions[0], '2 条学习内容、1 条记录和 1 条笔记，并替换', 'question');
    equal(saved(), data, 'the same data, and nothing of the old data');
    noErrors(other);
  },
  async '导入不正确的文件，或选择取消时，原数据不变'() {
    const app = await openLanguage(workspace([item('A')], SETTINGS));
    const before = stored();
    for (const [content, reason] of [
      ['{broken', '不是有效的 JSON'], ['null', '格式不正确'], [JSON.stringify({ ...workspace(), moduleType: 'planner' }), '不是外语学习区的备份'],
      [backup([{ title: 'no id' }]), '格式不正确'], [backup([], { schemaVersion: 3 }), '格式不正确'], [backup([item('B', { prompt: 'x'.repeat(5 * 1024 * 1024) })]), '超过 5 MB']
    ]) {
      await importFile(app, content);
      contains(toast(app), reason, 'reason');
    }
    equal(app.questions, [], 'no question for a wrong file');
    app.answer = false;
    await importFile(app, backup([item('B')]));
    equal([app.questions.length, stored()], [1, before], 'cancelled');
    app.answer = true;
    const allowSaving = stopSaving(app);
    await importFile(app, backup([item('B')]));
    contains(toast(app), '保存失败', 'the storage is full');
    allowSaving();
    await showTab(app, 'content');
    equal([titles(app), saved().items], [['A'], JSON.parse(before).items], 'still the old data');
    noErrors(app);
  },
  async '导入时说明有多少条笔记不会导入'() {
    const app = await openLanguage(workspace([], SETTINGS));
    app.answer = false; // only read the question, do not import
    const before = { ...localStorage };
    await importFile(app, backup([], { notes: [{ wrong: 1 }, { wrong: 2 }] }));
    contains(app.questions.join(), '2 条笔记缺少必要信息', 'question before the import');
    equal({ ...localStorage }, before, 'nothing changes when the import is refused');
    noErrors(app);
  },
  async '可以导入版本 1 的备份'() {
    const app = await openLanguage(workspace([item('OLD')], SETTINGS));
    await importFile(app, versionOne());
    equal([saved().schemaVersion, saved().items.map(entry => entry.status)], [2, ['not_started', 'review', 'mastered']], 'upgraded');
  },
  async '导入的内容编号重复时，删除一条不影响另一条'() {
    const app = await openLanguage(workspace([], SETTINGS));
    await importFile(app, backup([item('A', { id: 'same' }), item('B', { id: 'same' })], { notes: [note('N1', 'A', { id: 'n', itemId: 'same' }), note('N2', 'A', { id: 'n', itemId: 'same' })] }));
    await openItem(app, 'A');
    await press(app, app.$$('.lw-note').find(entry => entry.textContent.includes('N1')), '删除');
    equal(saved().notes.map(entry => entry.text), ['N2'], 'notes');
    await press(app, '.lw-detail', '删除');
    equal([titles(app), saved().items.map(entry => entry.title)], [['B'], ['B']], 'items');
  },
  async '导入的时间是数字时，页面仍能使用'() {
    const time = Date.parse('2026-12-05T00:00:00.000Z');
    const app = await openLanguage(workspace([], SETTINGS));
    await importFile(app, backup([item('A', { createdAt: time, updatedAt: time, lastStudiedAt: time }), item('B')], { records: [record('A', { at: time }), record('B')], notes: [note('N1', 'A', { createdAt: time }), note('N2', 'A')] }));
    equal([titles(app), savedItem('A').lastStudiedAt], [['A', 'B'], '2026-12-05T00:00:00.000Z'], 'home page');
    await showTab(app, 'records');
    equal(app.$$('.lw-records strong').length, 2, 'records');
    await showTab(app, 'content');
    await openItem(app, 'A');
    equal(app.$$('.lw-note').length, 2, 'notes');
    noErrors(app);
  },
  async '两个页面同时打开：各自新增的内容都保留，并显示最新数据'() {
    const app = await openLanguage(workspace([item('A')]));
    const other = await openSecondPage();
    try {
      await press(app, '.lw-heading', '新增学习内容');
      fillIn(app, { 'lw-title': 'FROM-1' });
      await app.submit('#lw-form');
      await other.click('[data-act="tab"][data-tab="mistakes"]');
      equal(saved().items.length, 2, 'changing the tab of the old page keeps the new item');
      await other.click('.lw-heading [data-act="add"]');
      other.$('#lw-title').value = 'FROM-2';
      await other.submit('#lw-form');
      equal(titles(other), ['FROM-2', 'FROM-1', 'A'], 'second page');
      await openItem(app, 'A');
      await press(app, '.lw-detail', '返回');
      equal(titles(app).sort(), ['A', 'FROM-1', 'FROM-2'], 'first page');
      equal(saved().records.length, 1, 'record of the first page');
      noErrors(app);
    } finally { other.close(); }
  },
  async '两个页面同时打开：正在编辑的内容在另一个页面被删除时，输入保存为新内容'() {
    const app = await openLanguage(workspace([item('A'), item('B')]));
    const other = await openSecondPage();
    try {
      await press(app, card(app, 'A'), '编辑');
      fillIn(app, { 'lw-title': 'A2' });
      other.page.confirm = () => true;
      await other.click('[data-act="delete"][data-id="id-A"]');
      equal(saved().items.map(entry => entry.title), ['B'], 'deleted on the second page');
      await app.submit('#lw-form');
      equal(saved().items.map(entry => entry.title), ['A2', 'B'], 'the typed text is not lost');
    } finally { other.close(); }
  },
  async '两个页面同时打开：一边恢复损坏的数据后，另一边也能继续使用'() {
    const app = await openLanguage('{broken');
    const other = await openSecondPage();
    try {
      catchFiles(app);
      await showTab(app, 'settings');
      await importFile(app, backup([item('A')]));
      await other.click('[data-act="tab"][data-tab="content"]');
      equal([titles(other), other.$('.lw-alert')], [['A'], null], 'second page');
      equal(savedItem('A')?.title, 'A', 'the restored data is kept');
    } finally { other.close(); }
  },
  async '另一个页面保存了无法识别的数据时，转为只读，不覆盖'() {
    const app = await openLanguage(workspace([item('A')]));
    const newer = JSON.stringify({ schemaVersion: 3, future: true });
    localStorage.setItem(KEY, newer);
    await press(app, card(app, 'A'), '删除');
    await showTab(app, 'settings');
    equal(stored(), newer, 'unchanged');
    contains(alertText(app), '只读', 'message');
    const files = catchFiles(app);
    await press(app, ROOT, '导出 JSON');
    await wait(50);
    equal(files[0].text, newer, 'the new data can be exported');
  }
};
