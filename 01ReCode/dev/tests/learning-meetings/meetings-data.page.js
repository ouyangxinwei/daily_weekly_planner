// AI import, files, damaged data and two open pages. Run as a part of learning-meetings.page.js.
import { catchFiles, openAgain, stopSaving, wait } from '../shared/app.js';
import { check, contains, equal, noErrors } from '../shared/check.js';
import { dayInJapan as day } from '../shared/data.js';
import {
  add, card, chooseImportFile, FEE, fillIn, filter, FORM, importError, importFile, KEY, meeting, message, OPEN, openMeetings, press, preview, previewed,
  ROOT, saved, savedTitles, stored, titles
} from './meetings-helpers.js';

const event = (title, fields) => ({ title, start_date: '2030-05-10', ...fields });
const MAY = '2030-05';
const buttons = app => app.$$(ROOT + ' button').map(button => button.textContent);

// Two pages with the same data, both showing the meetings.
async function twoPages(data, test) {
  const app = await openMeetings(data);
  const other = await openAgain();
  try {
    await other.click(OPEN);
    await test(app, other);
    noErrors(app);
    noErrors(other);
  } finally { other.close(); }
}

export const tests = {
  async 'AI 导入：提示词包含月份和活动信息，缺少时提示'() {
    const app = await openMeetings();
    await press(app, 'AI 解析助手');
    await press(app, '复制提示词');
    contains(message(app), '请先在「活动信息」里粘贴', 'no text');
    let copied = null;
    Object.defineProperty(app.page.navigator, 'clipboard', { value: { writeText: async text => { copied = text; } } });
    await app.type('#meeting-filter-month', '2028-02');
    await app.type('#meeting-input-text', 'EVENT TEXT');
    await press(app, '复制提示词');
    equal(message(app), '已复制。', 'message');
    contains(copied, '2028-02-01 ～ 2028-02-29', 'month');
    contains(copied, '"""\nEVENT TEXT\n"""', 'text');
    equal([app.$('#meeting-filter-month').value, app.$('#meeting-input-text').value], ['2028-02', 'EVENT TEXT'], 'input is kept');
    app.$('.lm-prompt-details').open = true;
    await wait(50);
    equal(app.$('.lm-prompt').value, copied, 'the shown prompt is the copied one');
    await app.type('#meeting-input-text', 'OTHER');
    contains(app.$('.lm-prompt').value, 'OTHER', 'the shown prompt follows the input');
    noErrors(app);
  },
  async 'AI 导入：不能自动复制时不说“已复制”，显示提示词供手动复制'() {
    const app = await openMeetings();
    Object.defineProperty(app.page.navigator, 'clipboard', { value: { writeText: async () => { throw new Error('refused'); } } });
    app.doc.execCommand = () => false;
    await press(app, 'AI 解析助手');
    await app.type('#meeting-input-text', 'EVENT TEXT');
    await press(app, '复制提示词');
    await wait(50);
    contains(message(app), '手动复制', 'message');
    equal(app.$('.lm-prompt-details').open, true, 'the prompt is open');
    contains(app.$('.lm-prompt').value, 'EVENT TEXT', 'prompt');
  },
  async 'AI 导入：预览后确认才保存，月份以外和重复的不导入'() {
    const app = await openMeetings([meeting('KNOWN', { startDate: '2030-05-10' })]);
    const before = stored();
    await preview(app, '```json\n' + JSON.stringify([
      event('NEW', { start_time: '9:30', end_time: '10:30' }), event('KNOWN'), event('KNOWN', { start_date: '2030-05-11' }), event('NEW'),
      event('APRIL', { start_date: '2030-04-30' }), event('OVER', { start_date: '2030-04-30', end_date: '2030-05-01' }), event('JUNE', { start_date: '2030-06-01' })
    ]) + '\n```', MAY);
    equal(previewed(app), ['2030-05-10 09:30–10:30 · NEW', '2030-05-11 · 全天 · KNOWN', '2030-04-30 – 2030-05-01 · 全天 · OVER'], 'preview');
    contains(app.text(ROOT), '可导入 3 条；2 条不在所选月份已忽略；跳过 2 条', 'numbers');
    equal(stored(), before, 'the preview saves nothing');
    await press(app, '导入 3 条');
    equal([savedTitles(), message(app)], [['KNOWN', 'NEW', 'KNOWN', 'OVER'], '已导入 3 条会议。'], 'imported');
    equal(saved()[0], JSON.parse(before)[0], 'the known meeting is not changed');
    equal(titles(app).length, 4, 'list');
    noErrors(app);
  },
  async 'AI 导入：任一条无效则全部拒绝，并说明是第几条'() {
    const app = await openMeetings([meeting('A')]);
    const before = stored();
    for (const [content, reason] of [
      ['{broken', 'JSON 格式错误'], ['{}', 'JSON 必须是数组'], ['null', 'JSON 必须是数组'], ['', 'JSON 格式错误'],
      [[event('X'), event('')], '第 2 条'], [[event('X', { start_date: '2030-02-30' })], '第 1 条'], [[event('X'), event('Y'), { title: 'Z' }], '第 3 条'], [[null], '第 1 条']
    ]) {
      await preview(app, content, MAY);
      contains(importError(app), reason, 'reason for ' + JSON.stringify(content));
      equal([previewed(app), buttons(app).filter(label => /导入 \d/.test(label))], [[], []], 'no preview');
      equal(app.$('.lm-paste').value, typeof content === 'string' ? content : JSON.stringify(content), 'the text is kept');
    }
    await preview(app, [event('A', { start_date: meeting('A').startDate })], meeting('A').startDate.slice(0, 7));
    contains(app.text(ROOT), '可导入 0 条；0 条不在所选月份已忽略；跳过 1 条', 'only known meetings');
    equal(buttons(app).filter(label => /导入 \d/.test(label)), [], 'nothing to import');
    equal(stored(), before, 'nothing is saved');
    noErrors(app);
  },
  async 'AI 导入：保存失败时预览和粘贴的内容还在'() {
    const app = await openMeetings([meeting('A')]);
    const before = stored();
    await preview(app, [event('NEW')], MAY);
    const allowSaving = stopSaving(app);
    await press(app, '导入 1 条');
    contains(message(app), '保存失败', 'message');
    equal([stored() === before, previewed(app).length], [true, 1], 'data and preview');
    contains(app.$('.lm-paste').value, 'NEW', 'text');
    allowSaving();
    await press(app, '导入 1 条');
    equal(savedTitles(), ['A', 'NEW'], 'imported later');
  },
  async '导出后再导入，数据完全相同'() {
    const data = [
      meeting('A', { startTime: '10:00', endTime: '12:00', endDate: day(5), location: 'P, "Q"; \\ 東京', cost: '0円', feeType: 'free', description: 'L1\nL2 🎉', url: 'https://example.com/?a=1&b=日本', reminderMinutes: 0 }),
      meeting('OLD', { startDate: '2020-01-01', region: 'other', format: 'recorded', feeType: 'paid', reminderMinutes: 10080 }), meeting('C')
    ];
    const app = await openMeetings(data);
    const files = catchFiles(app);
    await filter(app, FEE, 'free'); // a backup contains everything, also what the filter hides
    await press(app, '导出 JSON 备份');
    await wait(50);
    equal(files[0].name, 'learning-meetings-' + day() + '.json', 'file name');
    equal(JSON.parse(files[0].text), data, 'file');
    const other = await openMeetings();
    await importFile(other, files[0].text);
    equal(saved(), data, 'the same data in a new browser');
    await importFile(other, files[0].text).catch(() => {});
    equal(saved(), data, 'a second import adds nothing');
    noErrors(other);
  },
  async '没有会议时不导出'() {
    const app = await openMeetings();
    const files = catchFiles(app);
    for (const label of ['导出 JSON 备份', '导出全部']) {
      await press(app, label);
      equal([message(app), files], ['没有可导出的会议。', []], label);
    }
  },
  async '文件导入：不按月份筛选，确认前不保存，原有的会议不变'() {
    const app = await openMeetings([meeting('A', { location: 'MINE' })]);
    const before = saved();
    await chooseImportFile(app, [meeting('A', { location: 'FILE' }), meeting('OLD', { startDate: '2019-01-01' }), meeting('FAR', { startDate: '2040-01-01' })]);
    contains(app.text(ROOT), '可导入 2 条；跳过 1 条', 'numbers');
    equal(saved(), before, 'not yet saved');
    await press(app, '返回列表');
    equal(saved(), before, 'cancelled');
    await importFile(app, [meeting('A', { location: 'FILE' }), meeting('OLD', { startDate: '2019-01-01' }), meeting('FAR', { startDate: '2040-01-01' })]);
    equal([saved()[0], savedTitles()], [before[0], ['A', 'OLD', 'FAR']], 'imported');
    noErrors(app);
  },
  async '不正确的文件不导入，原数据不变'() {
    const app = await openMeetings([meeting('A')]);
    const before = stored();
    for (const [content, reason] of [['{broken', 'JSON 格式错误'], ['{"schemaVersion":2}', 'JSON 必须是数组'], [[meeting('B'), { title: 'no date' }], '第 2 条']]) {
      await chooseImportFile(app, content);
      contains(importError(app), reason, 'reason');
      equal(stored(), before, 'unchanged');
      await press(app, '返回列表');
      equal(titles(app), ['A'], 'list');
    }
    noErrors(app);
  },
  async '改名后再导入旧备份：两条都在，删除或编辑一条不影响另一条'() {
    const app = await openMeetings([meeting('RENAMED', { id: 'lm-1' })]);
    await importFile(app, [meeting('BEFORE', { id: 'lm-1' }), meeting('TWIN', { id: 'lm-1' })]);
    equal(new Set(saved().map(entry => entry.id)).size, 3, 'three ids');
    equal(saved()[0].id, 'lm-1', 'the existing meeting keeps its id');
    await press(app, '编辑', card(app, 'BEFORE'));
    fillIn(app, { title: 'EDITED' });
    await app.submit(FORM);
    equal(savedTitles(), ['RENAMED', 'EDITED', 'TWIN'], 'edited one');
    await press(app, '删除', card(app, 'EDITED'));
    equal([savedTitles(), titles(app).sort()], [['RENAMED', 'TWIN'], ['RENAMED', 'TWIN']], 'deleted one');
    noErrors(app);
  },
  async '以前留下的重复编号：打开时分开，两个页面看到的编号相同'() {
    await twoPages([meeting('A', { id: 'lm-1' }), meeting('B', { id: 'lm-1' })], async (app, other) => {
      const ids = page => page.$$('.lm-item').map(entry => entry.dataset.meetingId);
      equal([new Set(ids(app)).size, ids(other)], [2, ids(app)], 'ids');
      await press(app, '编辑', card(app, 'B'));
      await add(other, { title: 'C', startDate: day(9) });
      fillIn(app, { title: 'B2' });
      await app.submit(FORM);
      equal(savedTitles(), ['A', 'B2', 'C'], 'the edited meeting is still found');
    });
  },
  async '数据损坏：说明原因，不能修改，任何操作都不覆盖原文'() {
    for (const raw of ['{broken', '{"title":"x"}', 'null', JSON.stringify([meeting('A'), { id: 'lm-x', title: '', startDate: 'x' }])]) {
      const app = await openMeetings(raw);
      equal(buttons(app), ['导入 JSON 文件'], 'only the import is offered');
      contains(message(app), '读取本地数据失败', 'reason');
      await chooseImportFile(app, '[]');
      await app.type('#meeting-input-text', 'TEXT');
      await press(app, '复制提示词');
      check(app.$('.lm-paste'), 'the import page is still there', app.text(ROOT));
      await press(app, '返回列表');
      contains(message(app), '读取本地数据失败', 'reason after going back');
      equal(buttons(app), ['导入 JSON 文件'], 'import after going back');
      await app.click('#workspace-plan');
      await app.click(OPEN);
      contains(message(app), '读取本地数据失败', 'reason after opening again');
      equal(stored(), raw, 'the original is kept');
      noErrors(app);
    }
  },
  async '数据损坏：导入备份后恢复，恢复前先下载原文，之后可以正常使用'() {
    const app = await openMeetings('{broken');
    const files = catchFiles(app);
    const allowSaving = stopSaving(app);
    await importFile(app, [meeting('RESTORED')]);
    contains(message(app), '保存失败', 'the storage is full');
    equal(stored(), '{broken', 'still the original');
    allowSaving();
    await press(app, '导入 1 条');
    await wait(50);
    equal(files.at(-1), { name: 'learning-meetings-before-recovery-' + day() + '.txt', text: '{broken' }, 'the original is downloaded');
    equal(saved(), [meeting('RESTORED')], 'restored');
    await add(app, { title: 'NEW', startDate: day(1) });
    equal([savedTitles(), titles(app)], [['RESTORED', 'NEW'], ['NEW', 'RESTORED']], 'can be used again');
    noErrors(app);
  },
  async '日历文件：单条和全部，“全部”只含筛选后即将举行的会议'() {
    const app = await openMeetings([
      meeting('A/B: 1', { feeType: 'free', startTime: '09:00' }), meeting('PAID', { feeType: 'paid' }), meeting('PAST', { feeType: 'free', startDate: day(-3) }), meeting('PAST-PAID', { feeType: 'paid', startDate: day(-3) })
    ]);
    const files = catchFiles(app);
    const names = async () => { await wait(50); return [...files.at(-1).text.matchAll(/^SUMMARY:(.*)\r$/gm)].map(match => match[1]); };
    await press(app, '导出全部');
    equal([await names(), files[0].name], [['PAID', 'A/B: 1'], 'learning-meetings-' + day() + '.ics'], 'upcoming');
    await filter(app, FEE, 'free');
    await press(app, '导出全部');
    equal(await names(), ['A/B: 1'], 'upcoming and free');
    await press(app, '导出 .ics', card(app, 'A/B: 1'));
    equal([await names(), files.at(-1).name], [['A/B: 1'], 'meeting-A-B-1-' + day(3) + '.ics'], 'one meeting');
    await press(app, '删除', card(app, 'A/B: 1'));
    await press(app, '导出全部');
    equal(await names(), ['PAST'], 'without upcoming meetings the filtered past ones are exported');
    noErrors(app);
  },
  async '两个页面同时打开：各自新增、编辑、删除的结果都保留'() {
    await twoPages([meeting('A'), meeting('B'), meeting('C')], async (app, other) => {
      await add(app, { title: 'FROM-1', startDate: day(1) });
      await add(other, { title: 'FROM-2', startDate: day(2) });
      equal([savedTitles(), titles(other)], [['A', 'B', 'C', 'FROM-1', 'FROM-2'], ['FROM-1', 'FROM-2', 'A', 'B', 'C']], 'added');
      await press(app, '删除', card(app, 'A'));
      equal(savedTitles(), ['B', 'C', 'FROM-1', 'FROM-2'], 'deleted');
      await press(other, '编辑', card(other, 'B'));
      fillIn(other, { title: 'B2' });
      await other.submit(FORM);
      equal(savedTitles(), ['B2', 'C', 'FROM-1', 'FROM-2'], 'edited');
      await importFile(app, [meeting('FILE')]);
      equal(savedTitles(), ['B2', 'C', 'FROM-1', 'FROM-2', 'FILE'], 'imported');
      const files = catchFiles(other);
      await press(other, '导出 JSON 备份');
      await press(other, '导出全部');
      await wait(50);
      equal(JSON.parse(files[0].text), saved(), 'the backup is complete');
      equal(files[1].text.match(/BEGIN:VEVENT/g).length, 5, 'the calendar file is complete');
    });
  },
  async '两个页面同时打开：预览后另一个页面已导入相同内容时，不重复导入'() {
    await twoPages([], async (app, other) => {
      for (const page of [app, other]) await preview(page, [event('X'), event('Y')], MAY);
      await press(other, '返回列表');
      await add(other, { title: 'X', startDate: '2030-05-10' });
      await app.language('en');
      await app.language('zh');
      await press(app, '导入 2 条');
      equal([savedTitles(), message(app)], [['X', 'Y'], '已导入 1 条会议。'], 'only the new one');
    });
  },
  async '两个页面同时打开：正在编辑的会议在另一个页面被删除时，输入保存为新的一条'() {
    await twoPages([meeting('A'), meeting('B')], async (app, other) => {
      await press(app, '编辑', card(app, 'A'));
      fillIn(app, { title: 'A2' });
      await press(other, '删除', card(other, 'A'));
      await app.submit(FORM);
      equal(savedTitles(), ['B', 'A2'], 'the typed text is not lost');
      await press(other, '删除', card(other, 'B'));
      await press(app, '编辑', card(app, 'B'));
      equal([Boolean(app.$(FORM)), titles(app)], [false, ['A2']], 'a deleted meeting is not opened, the list is up to date');
    });
  },
  async '两个页面同时打开：清空前告知最新的数量'() {
    await twoPages([meeting('A')], async (app, other) => {
      await add(other, { title: 'B', startDate: day(1) });
      app.answer = false;
      await press(app, '清空');
      contains(app.questions[0], '2 条', 'question');
      // The other page saves while the question is open.
      app.page.confirm = question => {
        app.questions.push(question);
        if (app.questions.length === 2) localStorage.setItem(KEY, JSON.stringify([...saved(), meeting('C')]));
        return app.questions.length === 2;
      };
      await press(app, '清空');
      equal([app.questions.length, savedTitles()], [3, ['A', 'B', 'C']], 'asked again, and nothing is lost');
      contains(app.questions[2], '3 条', 'new number');
    });
  },
  async '两个页面同时打开：一边恢复损坏的数据后，另一边也能继续使用'() {
    await twoPages('{broken', async (app, other) => {
      catchFiles(app);
      const files = catchFiles(other);
      await importFile(app, [meeting('RESTORED')]);
      await importFile(other, [meeting('MORE')]);
      equal([savedTitles(), files], [['RESTORED', 'MORE'], []], 'the restored data is kept');
    });
  },
  async '另一个页面保存了无法识别的数据时，不覆盖，已填写的内容还在'() {
    const app = await openMeetings([meeting('A')]);
    await press(app, '新增会议');
    fillIn(app, { title: 'TYPED', startDate: day(1) });
    localStorage.setItem(KEY, '{"newer":true}');
    await app.submit(FORM);
    equal([stored(), app.$(FORM)?.elements.title.value], ['{"newer":true}', 'TYPED'], 'data and input');
    contains(message(app), '恢复', 'message');
    await press(app, '取消');
    equal(buttons(app), ['导入 JSON 文件'], 'only the import is offered');
    noErrors(app);
  }
};
