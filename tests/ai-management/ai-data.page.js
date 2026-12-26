// Files, damaged data and data of version 1. Run as a part of ai-management.page.js.
import { catchFiles, stopSaving, wait } from '../shared/app.js';
import { check, contains, equal, noErrors } from '../shared/check.js';
import {
  add, backup, importFile, KEY, library, message, names, openTools, press, rate, ROOT, saved, savedNames, savedTool, STAMP, stored, tool
} from './ai-helpers.js';

const INVALID = 'JSON 文件无效或版本不兼容，未修改本地数据。';
const SAVE_FAILED = '本地保存失败，原数据已保留。';
const FULL = [
  tool('A', { fullName: 'Full A', primaryFunction: '写作', category: '我的分类', voiceSupport: 'yes', note: 'L1\nL2 "q" 🎉', rating: 5, clickCount: 12, lastClickedAt: '2026-12-03T04:05:06.789Z' }),
  tool('HIDDEN', { visible: false, rating: 1, voiceSupport: 'no', url: 'http://hidden.example/?a=1&b=2' }), tool('C')
];

export const tests = {
  async '导出：包含全部工具，也包含筛选掉的和隐藏的；再导入后数据相同'() {
    const app = await openTools(library(FULL, { categories: ['其他', '我的分类'] }));
    const files = catchFiles(app);
    await app.type('#aiwm-search', 'nothing');
    await press(app, 'export-json');
    await wait(50);
    check(/^ai-work-management-\d{4}-\d\d-\d\dT[\d-]+\.json$/.test(files[0].name), 'file name', files[0].name);
    const { exportedAt, ...content } = JSON.parse(files[0].text);
    check(Date.now() - Date.parse(exportedAt) < 5000, 'time of the export', exportedAt);
    equal(content, { format: 'planner-ai-work-management-backup', formatVersion: 1, data: library(FULL, { categories: ['其他', '我的分类'] }) }, 'content');
    equal(message(app), 'JSON 备份已导出。', 'message');
    await importFile(app, files[0].text);
    equal(saved(), FULL, 'imported into the same browser');
    const other = await openTools([]);
    await importFile(other, files[0].text);
    equal([saved(), JSON.parse(stored()).categories], [FULL, ['其他', '我的分类']], 'imported into another browser');
    noErrors(other);
  },
  async '导出后再导入：很长的分类名称也可以'() {
    const name = '分类'.repeat(50);
    const app = await openTools([tool('A')]);
    const files = catchFiles(app);
    await add(app, { shortName: 'LONG', url: 'https://long.example/', category: name });
    await press(app, 'export-json');
    await wait(50);
    const other = await openTools([]);
    await importFile(other, files[0].text);
    equal([savedNames(), savedTool('LONG')?.category], [['A', 'LONG'], name], 'imported');
  },
  async '合并导入：确认前显示新增和更新的数量；相同编号整条更新，只在本地的保留'() {
    const app = await openTools([tool('MINE', { rating: 4, clickCount: 8 }), tool('BOTH', { note: 'LOCAL', rating: 5, clickCount: 9 })]);
    const mine = saved()[0];
    const fromFile = tool('RENAMED', { id: 'tool-BOTH', rating: 1, visible: false, clickCount: 2, category: 'FILE' });
    await importFile(app, backup([fromFile, tool('N1'), tool('N2')], { categories: ['FILE', '其他'] }));
    equal(app.questions.length, 1, 'one question');
    contains(app.questions[0], '新增工具：2，更新工具：1', 'numbers');
    equal(saved(), [mine, fromFile, tool('N1'), tool('N2')], 'saved');
    equal(JSON.parse(stored()).categories, ['其他', 'FILE'], 'categories');
    equal([names(app), message(app)], [['MINE', 'N1', 'N2'], 'JSON 数据导入完成。'], 'page');
    noErrors(app);
  },
  async '取消导入：数据不变；之后可以再选择同一个文件'() {
    const app = await openTools([tool('A')]);
    const before = stored();
    app.answer = false;
    await importFile(app, backup([tool('A', { rating: 1 }), tool('B')]));
    equal([stored() === before, names(app)], [true, ['A']], 'cancelled');
    app.answer = true;
    equal(app.$('#aiwm-import-file').value, '', 'the field is empty again');
    await importFile(app, backup([tool('A', { rating: 1 }), tool('B')]));
    equal(savedNames(), ['A', 'B'], 'imported');
  },
  async '导入时保存失败：数据和列表不变'() {
    const app = await openTools([tool('A')]);
    const before = stored();
    stopSaving(app);
    await importFile(app, backup([tool('A', { rating: 1 }), tool('B')]));
    equal([stored() === before, names(app), message(app)], [true, ['A'], SAVE_FAILED], 'nothing changed');
  },
  async '不正确的文件：不询问、不导入、说明原因；一条不正确则全部拒绝'() {
    const app = await openTools([tool('A')]);
    const before = stored();
    for (const [what, content] of Object.entries({
      'not JSON': '{broken', 'nothing': '', 'null': 'null', 'a list': '[]', 'another module': '{"schemaVersion":1,"plans":[]}',
      'a newer version': library([tool('B')], { schemaVersion: 3 }), 'another format': { ...backup([tool('B')]), format: 'x' },
      'a newer format': { ...backup([tool('B')]), formatVersion: 2 }, 'the same id twice': backup([tool('B', { id: 'x' }), tool('C', { id: 'x' })]),
      'no name': backup([tool('B'), tool('C', { shortName: ' ' })]), 'no id': backup([tool('B'), tool('C', { id: '' })]),
      'no web address': backup([tool('B'), tool('C', { url: 'javascript:alert(1)' })]), 'six stars': backup([tool('B', { rating: 6 })]),
      'stars as text': backup([tool('B', { rating: '5' })]), 'negative clicks': backup([tool('B', { clickCount: -1 })]), 'an empty tool': backup([tool('B'), null]),
      'too large': JSON.stringify(backup([tool('B')])) + ' '.repeat(5 * 1024 * 1024)
    })) {
      await rate(app, 'A', 3); // clears the message
      await importFile(app, content);
      equal([message(app), app.questions, savedNames()], [INVALID, [], ['A']], what);
    }
    equal({ ...saved()[0], rating: null }, JSON.parse(before).tools[0], 'the tool');
    noErrors(app);
  },
  async '导入时间或编号格式不同的文件：改为通常的格式，列表排序和日期正确'() {
    const app = await openTools([tool('5', { lastClickedAt: '2026-12-05T00:00:00.000Z' }), tool('NUMBER', { id: '7' })]);
    await importFile(app, backup([
      tool('MS', { id: 6, lastClickedAt: Date.parse('2026-12-09T00:00:00Z'), createdAt: Date.parse(STAMP) }), tool('NUMBER2', { id: 7 }),
      tool('ZONE', { lastClickedAt: '2026-12-06T08:00:00+09:00' }), tool('BAD', { lastClickedAt: 'yesterday', createdAt: 'x' })
    ]));
    contains(app.questions[0] || '', '新增工具：3，更新工具：1', 'numbers');
    equal(saved().map(entry => [entry.id, entry.shortName]), [['tool-5', '5'], ['7', 'NUMBER2'], ['6', 'MS'], ['tool-ZONE', 'ZONE'], ['tool-BAD', 'BAD']], 'ids');
    equal(['MS', 'ZONE', 'BAD'].map(name => savedTool(name).lastClickedAt), ['2026-12-09T00:00:00.000Z', '2026-12-05T23:00:00.000Z', null], 'last use');
    equal([savedTool('MS').createdAt, Number.isNaN(Date.parse(savedTool('BAD').createdAt))], [STAMP, false], 'created');
    await app.type('#aiwm-sort', 'recent', 'change');
    equal(names(app).slice(0, 3), ['MS', 'ZONE', '5'], 'order');
    await press(app, 'delete-tool', 'MS');
    equal(savedTool('MS'), undefined, 'can be deleted');
    noErrors(app);
  },
  async '导入版本 1 的备份：保留工具，不导入账号'() {
    const { rating, ...old } = tool('OLD', { clickCount: 4 });
    const app = await openTools([tool('A')]);
    await importFile(app, { ...backup([old], { schemaVersion: 1 }), data: { ...library([old], { schemaVersion: 1 }), accounts: [{ id: 'a', toolId: old.id, username: 'SECRET' }] } });
    equal(savedTool('OLD'), tool('OLD', { clickCount: 4 }), 'tool');
    check(!stored().includes('SECRET'), 'no account');
    noErrors(app);
  },
  async '版本 1 升级：工具资料保留，账号资料删除'() {
    const tools = [tool('A', { note: 'N', clickCount: 3, visible: false }), tool('B', { category: 'X' })].map(({ rating, ...entry }) => entry);
    const app = await openTools({ schemaVersion: 1, updatedAt: STAMP, categories: ['X'], tools, accounts: [{ id: 'a', toolId: 'tool-A', username: 'SECRET' }] });
    equal(JSON.parse(stored()), library(tools.map(entry => ({ ...entry, rating: null })), { categories: ['X'] }), 'saved');
    equal(names(app), ['B'], 'shown');
    noErrors(app);
  },
  async '版本 1 升级时保存失败：原文不变，不能修改'() {
    const text = JSON.stringify({ schemaVersion: 1, updatedAt: STAMP, categories: [], tools: [], accounts: [] });
    const app = await openTools(text, { refuseSaving: key => key === KEY });
    equal([stored(), Boolean(app.$('.aiwm-error')), app.$('[data-ai="add-tool"]')], [text, true, null], 'only the recovery is offered');
  },
  async '以前留下的重复编号：打开时分开，删除一条时另一条保留'() {
    const app = await openTools([tool('A', { id: 'x' }), tool('B', { id: 'x' }), tool('C', { id: 'x-2' })]);
    await press(app, 'delete-tool', 'A');
    equal([savedNames(), new Set(saved().map(entry => entry.id)).size], [['B', 'C'], 2], 'deleted one');
    noErrors(app);
  },
  async '数据损坏：不写入预设工具，不能修改，切换页面和语言后原文不变'() {
    for (const raw of ['{broken', 'null', '[]', '""', '{"schemaVersion":3,"tools":[],"categories":[]}', JSON.stringify(library([tool('A', { rating: 9 })])), JSON.stringify(library([{ id: 'x' }]))]) {
      const app = await openTools(raw);
      equal([...new Set(app.$$(ROOT + ' button').map(button => button.dataset.ai))], ['import-json'], 'only the import is offered for ' + raw);
      contains(app.text(ROOT), '本地数据读取失败', 'reason');
      await app.click('#workspace-plan');
      await app.click('#workspace-ai');
      await app.language('en');
      await app.language('zh');
      equal(stored(), raw, 'the original is kept');
      noErrors(app);
    }
  },
  async '数据损坏：取消、文件不正确或保存失败时，原文不变，并说明原因'() {
    const app = await openTools('{broken');
    catchFiles(app);
    await importFile(app, '{also broken');
    equal([message(app), stored(), app.questions], [INVALID, '{broken', []], 'wrong file');
    app.answer = false;
    await importFile(app, backup([tool('A')]));
    equal([app.questions, stored()], [['当前本地数据无法读取。将使用此 JSON 文件恢复 AI 工具资料，继续吗？'], '{broken'], 'cancelled');
    app.answer = true;
    const allowSaving = stopSaving(app);
    await importFile(app, backup([tool('A')]));
    equal([message(app), stored(), app.$('[data-ai="add-tool"]')], [SAVE_FAILED, '{broken', null], 'the storage is full');
    allowSaving();
    await importFile(app, backup([tool('A')]));
    equal([savedNames(), names(app)], [['A'], ['A']], 'restored later');
    noErrors(app);
  },
  async '数据损坏：恢复前先下载原文，恢复后与文件相同，可以继续使用'() {
    const app = await openTools('{broken');
    const files = catchFiles(app);
    await importFile(app, backup(FULL, { categories: ['其他', '我的分类'] }));
    await wait(50);
    equal(files.map(file => file.text), ['{broken'], 'the original is downloaded');
    contains(files[0].name, 'ai-work-management-before-recovery-', 'file name');
    equal(JSON.parse(stored()), library(FULL, { categories: ['其他', '我的分类'] }), 'the same as the file');
    equal(message(app), 'JSON 数据恢复完成。', 'message');
    await add(app, { shortName: 'NEW', url: 'https://new.example/' });
    await rate(app, 'C', 2);
    equal([savedNames(), savedTool('C').rating], [['A', 'HIDDEN', 'C', 'NEW'], 2], 'can be used again');
    noErrors(app);
  }
};
