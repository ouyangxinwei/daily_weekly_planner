// The same data open in two pages. Run as a part of ai-management.page.js.
import { catchFiles, missStorageEvents, wait } from '../shared/app.js';
import { check, contains, equal, noErrors } from '../shared/check.js';
import {
  add, backup, DIALOG, edit, filledIn, fillIn, FORM, importFile, KEY, library, message, names, openTools, press, rate, ROOT, row, saved,
  savedNames, savedTool, stored, tool, twoPages, visit
} from './ai-helpers.js';

const save = tools => localStorage.setItem(KEY, JSON.stringify(library(tools)));

// Every kind of change, by turns in the two pages.
async function changeByTurns(app, other) {
  await add(app, { shortName: 'FROM-1', url: 'https://one.example/' });
  await add(other, { shortName: 'FROM-2', url: 'https://two.example/' });
  await press(app, 'delete-tool', 'A');
  await rate(other, 'B', 4);
  await edit(app, 'C', { note: 'EDITED' });
  await visit(other, 'C');
  await visit(app, 'C');
  await press(other, 'visibility', 'D');
  await importFile(app, backup([tool('FILE')]));
  await importFile(other, backup([tool('FILE-2')]));
  await visit(app, 'B');
  equal(savedNames(), ['B', 'C', 'D', 'FROM-1', 'FROM-2', 'FILE', 'FILE-2'], 'added, deleted and imported');
  const { rating, clickCount } = savedTool('B'), c = savedTool('C');
  equal([rating, clickCount, c.note, c.clickCount, savedTool('D').visible], [4, 1, 'EDITED', 2, false], 'changed');
}

export const tests = {
  async '两个页面同时打开：各自的新增、编辑、删除、评分、点击和导入都保留'() {
    await twoPages([tool('A'), tool('B'), tool('C'), tool('D')], async (app, other) => {
      await changeByTurns(app, other);
      await wait(50);
      equal(names(other), names(app), 'both show the same');
    });
  },
  async '两个页面同时打开，更新通知还没到就操作：同样都保留'() {
    await twoPages([tool('A'), tool('B'), tool('C'), tool('D')], async (app, other) => {
      missStorageEvents(app);
      missStorageEvents(other);
      await changeByTurns(app, other);
      const files = catchFiles(other);
      await add(app, { shortName: 'LAST', url: 'https://last.example/' });
      await press(other, 'export-json');
      await wait(50);
      equal(JSON.parse(files[0].text).data.tools, saved(), 'the backup is complete');
      await add(app, { shortName: 'LATER', url: 'https://later.example/' });
      await other.click('#workspace-plan');
      await other.click('#workspace-ai');
      check(names(other).includes('LATER'), 'up to date after coming back', names(other));
    });
  },
  async '确认窗口打开期间另一个页面保存了数据：删除后仍保留'() {
    const app = await openTools([tool('A'), tool('B')]);
    app.page.confirm = () => { save([...saved(), tool('MEANWHILE')]); return true; };
    await press(app, 'delete-tool', 'A');
    equal([savedNames(), names(app)], [['B', 'MEANWHILE'], ['B', 'MEANWHILE']], 'only the chosen tool is deleted');
  },
  async '确认导入期间数量有变化：用新的数量再问一次'() {
    const app = await openTools([tool('A')]);
    app.page.confirm = question => {
      app.questions.push(question);
      if (app.questions.length === 1) save([...saved(), tool('B')]);
      return app.questions.length < 3;
    };
    await importFile(app, backup([tool('B', { note: 'FILE' }), tool('C')]));
    equal(app.questions.length, 2, 'asked again');
    contains(app.questions[1] || '', '新增工具：1，更新工具：1', 'new numbers');
    equal([savedNames(), savedTool('B').note], [['A', 'B', 'C'], 'FILE'], 'imported');
  },
  async '正在编辑的工具在另一个页面被删除：输入保存为新的一条，不丢失'() {
    await twoPages([tool('A'), tool('B')], async (app, other) => {
      missStorageEvents(app);
      await press(app, 'edit-tool', 'A');
      fillIn(app, { shortName: 'A2', note: 'TYPED' });
      await press(other, 'delete-tool', 'A');
      await app.submit(FORM);
      equal([savedNames(), savedTool('A2')?.note], [['B', 'A2'], 'TYPED'], 'saved');
    });
  },
  async '对已在另一个页面删除的工具操作：提示已不存在，列表更新，不出错'() {
    for (const act of [app => rate(app, 'A', 5), app => press(app, 'visibility', 'A'), app => press(app, 'edit-tool', 'A'), app => visit(app, 'A')]) {
      const app = await openTools([tool('A'), tool('B')]);
      missStorageEvents(app);
      save([tool('B')]);
      await act(app);
      equal([names(app), savedNames(), app.$(DIALOG).open], [['B'], ['B'], false], 'list, data and window');
      contains(message(app), '已不存在', 'message');
      noErrors(app);
    }
  },
  async '两边编辑同一个工具：以后保存的为准，点击次数仍然保留'() {
    await twoPages([tool('A')], async (app, other) => {
      await press(app, 'edit-tool', 'A');
      fillIn(app, { note: 'LATER' });
      await edit(other, 'A', { note: 'EARLIER' });
      await visit(other, 'A');
      await app.submit(FORM);
      equal([savedTool('A').note, savedTool('A').clickCount], ['LATER', 1], 'saved');
    });
  },
  async '另一个页面保存了无法识别的数据：不覆盖，正在填写的内容还在'() {
    const newer = '{"schemaVersion":3,"tools":[],"categories":[]}';
    const app = await openTools([tool('A')]);
    await press(app, 'edit-tool', 'A');
    fillIn(app, { note: 'TYPED' });
    localStorage.setItem(KEY, newer);
    await wait(50);
    await app.submit(FORM);
    equal([stored(), app.$(DIALOG)?.open, app.$(FORM) && filledIn(app).note], [newer, true, 'TYPED'], 'data and input');
    check(message(app), 'a message is shown');
    await press(app, 'close');
    await wait(50);
    contains(app.text(ROOT), '本地数据读取失败', 'the page explains it');
    const list = await openTools([tool('A')]);
    localStorage.setItem(KEY, newer);
    if (row(list, 'A')) await rate(list, 'A', 5);
    equal(stored(), newer, 'also without a window');
    noErrors(app);
  },
  async '数据损坏时，另一个页面先恢复：本页可以继续使用，不会再次整份替换'() {
    await twoPages('{broken', async (app, other) => {
      missStorageEvents(other);
      catchFiles(app);
      const files = catchFiles(other);
      await importFile(app, backup([tool('RESTORED')]));
      await importFile(other, backup([tool('MORE')]));
      equal([savedNames(), files], [['RESTORED', 'MORE'], []], 'the restored data is kept');
      await rate(app, 'RESTORED', 5);
      equal(savedTool('RESTORED').rating, 5, 'can be used again');
    });
  },
  async '数据损坏时，收到另一个页面的更新通知后可以继续使用'() {
    const app = await openTools('{broken');
    save([tool('A')]);
    await wait(100);
    const files = catchFiles(app);
    await press(app, 'export-json');
    equal([names(app), files.length], [['A'], 1], 'usable again');
    noErrors(app);
  }
};
