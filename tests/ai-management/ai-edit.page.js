// First use, adding, editing, deleting, rating and hiding. Run as a part of ai-management.page.js.
import { stopSaving } from '../shared/app.js';
import { check, contains, equal, noErrors } from '../shared/check.js';
import {
  add, cells, DIALOG, edit, filledIn, fillIn, FORM, KEY, library, message, names, openTools, press, rate, row, saved, savedNames, savedTool, stars,
  statistics, stored, tool, visit
} from './ai-helpers.js';

const SEEDS = ['ChatGPT', 'Claude', 'Gemini', 'Meta AI', 'Perplexity', 'DeepSeek', 'Qwen', 'WorkBuddy', 'Dola AI', 'Kimi AI'];
const SAVE_FAILED = '本地保存失败，原数据已保留。';

export const tests = {
  async '首次使用：保存并显示 10 个预设工具，都没有评分'() {
    const app = await openTools();
    equal(savedNames(), SEEDS, 'saved');
    equal(names(app), [...SEEDS].sort((a, b) => a.localeCompare(b)), 'shown');
    equal(statistics(app), ['10', '0', '—', '10'], 'numbers');
    check(saved().every(entry => entry.url.startsWith('https://') && entry.rating === null && entry.visible && entry.clickCount === 0), 'tools', saved());
    noErrors(app);
  },
  async '预设工具可以删除，重新打开后不会再次出现；全部删除后也一样'() {
    const app = await openTools();
    await press(app, 'delete-tool', 'Claude');
    const rest = SEEDS.filter(name => name !== 'Claude');
    equal([savedNames(), names(app).length], [rest, 9], 'deleted');
    const again = await openTools(stored());
    equal([savedNames(), names(again).includes('Claude')], [rest, false], 'opened again');
    for (const name of rest) await press(again, 'delete-tool', name);
    const empty = await openTools(stored());
    equal([saved(), names(empty), statistics(empty)[0]], [[], [], '0'], 'without tools');
    contains(empty.text('.aiwm-empty'), '暂无可显示的工具', 'text');
    noErrors(empty);
  },
  async '首次使用时保存失败：可以查看，保存恢复正常后可以继续使用'() {
    let full = true;
    const app = await openTools(null, { refuseSaving: key => full && key === KEY });
    equal([stored(), names(app).length], [null, 10], 'shown but not saved');
    await rate(app, 'Claude', 5);
    equal([message(app), stars(app, 'Claude'), stored()], [SAVE_FAILED, 0, null], 'still full');
    full = false;
    await rate(app, 'Claude', 5);
    equal([savedTool('Claude')?.rating, savedNames().length], [5, 10], 'saved later');
  },
  async '新增：保存全部内容，去掉两端空格'() {
    const app = await openTools([tool('A')]);
    await add(app, {
      shortName: ' NEW ', fullName: ' New Tool ', url: 'https://new.example/a?b=1', primaryFunction: ' 写作 ', category: ' 我的分类 ',
      voiceSupport: 'yes', rating: '4', note: ' L1\nL2 <b>&"\' '
    });
    const { id, createdAt, updatedAt, ...entry } = savedTool('NEW');
    equal(entry, {
      shortName: 'NEW', fullName: 'New Tool', url: 'https://new.example/a?b=1', primaryFunction: '写作', category: '我的分类', voiceSupport: 'yes',
      note: 'L1\nL2 <b>&"\'', rating: 4, visible: true, clickCount: 0, lastClickedAt: null
    }, 'saved');
    check(id.startsWith('tool-') && Date.now() - Date.parse(createdAt) < 5000 && createdAt === updatedAt, 'id and times', [id, createdAt, updatedAt]);
    equal([app.$(DIALOG).open, message(app), names(app)], [false, '工具已保存', ['NEW', 'A']], 'page');
    contains(cells(app, 'NEW')[4], 'L1\nL2 <b>&"\'', 'note as typed');
    check(JSON.parse(stored()).categories.includes('我的分类'), 'the category can be chosen later');
    noErrors(app);
  },
  async '编辑：窗口显示原内容，点击次数、隐藏状态和创建时间不变'() {
    const before = tool('A', { fullName: 'Full "A"', note: 'x\ny', rating: 3, voiceSupport: 'no', clickCount: 7, lastClickedAt: '2026-12-02T00:00:00.000Z', extra: 'keep' });
    const app = await openTools([before, tool('B')]);
    await press(app, 'edit-tool', 'A');
    equal(filledIn(app), {
      shortName: 'A', fullName: 'Full "A"', url: before.url, primaryFunction: '', category: '其他', voiceSupport: 'no', rating: '3', note: 'x\ny'
    }, 'form');
    fillIn(app, { shortName: 'A2' });
    await app.submit(FORM);
    const { updatedAt, ...after } = savedTool('A2');
    const { updatedAt: old, ...expected } = { ...before, shortName: 'A2' };
    equal(after, expected, 'saved');
    check(updatedAt > old, 'time of the change', updatedAt);
    equal(saved()[1], tool('B'), 'the other tool');
    noErrors(app);
  },
  async '名称或网址不正确：在编辑窗口中说明原因，数据和输入不变'() {
    const app = await openTools([tool('A')]);
    const before = stored();
    await press(app, 'edit-tool', 'A');
    for (const [values, reason] of [
      [{ shortName: '   ', url: 'https://a.example/' }, '工具名称不能为空。'], [{ shortName: 'X', url: 'ftp://a.example/' }, '请填写有效的官网网址。'],
      [{ shortName: 'X', url: 'javascript:alert(1)' }, '请填写有效的官网网址。']
    ]) {
      fillIn(app, { ...values, note: 'TYPED' });
      await app.submit(FORM);
      equal([message(app), app.$(DIALOG).open, filledIn(app).note, filledIn(app).url], [reason, true, 'TYPED', values.url], 'message and input');
      equal(stored(), before, 'data');
    }
    for (const values of [{ shortName: '', url: 'https://a.example/' }, { shortName: 'X', url: '' }, { shortName: 'X', url: 'no address' }]) {
      fillIn(app, values);
      check(!app.$(FORM).checkValidity(), 'the browser refuses the form', values);
    }
    noErrors(app);
  },
  async '保存失败：新增、编辑、删除、评分、隐藏和点击都不改变数据，窗口中的输入还在'() {
    const app = await openTools([tool('A', { rating: 2, clickCount: 3 })]);
    const before = stored();
    const allowSaving = stopSaving(app);
    await rate(app, 'A', 5);
    equal([message(app), stars(app, 'A')], [SAVE_FAILED, 2], 'rating');
    await press(app, 'visibility', 'A');
    equal([message(app), names(app)], [SAVE_FAILED, ['A']], 'hiding');
    await press(app, 'delete-tool', 'A');
    equal([message(app), names(app)], [SAVE_FAILED, ['A']], 'deleting');
    await visit(app, 'A');
    equal([message(app), cells(app, 'A')[5]], [SAVE_FAILED, '3'], 'clicks');
    for (const action of ['edit-tool', 'add-tool']) {
      await press(app, action);
      fillIn(app, { shortName: 'TYPED', url: 'https://typed.example/' });
      await app.submit(FORM);
      equal([message(app), app.$(DIALOG).open, filledIn(app).shortName], [SAVE_FAILED, true, 'TYPED'], action);
      if (action === 'edit-tool') await app.click(DIALOG + ' .aiwm-dialog-actions [data-ai="close"]');
    }
    equal(stored(), before, 'data');
    allowSaving();
    await app.submit(FORM);
    equal(savedNames(), ['A', 'TYPED'], 'the same window can be saved later');
    noErrors(app);
  },
  async '删除：先确认，取消时不变'() {
    const app = await openTools([tool('A'), tool('B')]);
    const before = stored();
    app.answer = false;
    await press(app, 'delete-tool', 'A');
    equal([app.questions, stored() === before, names(app)], [['确定删除此 AI 工具吗？'], true, ['A', 'B']], 'cancelled');
    app.answer = true;
    await press(app, 'delete-tool', 'A');
    equal([savedNames(), names(app), message(app)], [['B'], ['B'], '工具已删除'], 'deleted');
    noErrors(app);
  },
  async '评分：在列表中点击直接保存；清除评分通过编辑窗口'() {
    const app = await openTools([tool('A'), tool('B', { rating: 2 })]);
    await rate(app, 'A', 5);
    equal([savedTool('A').rating, stars(app, 'A'), statistics(app)], [5, 5, ['2', '2', '3.5', '0']], 'rated');
    await rate(app, 'A', 1);
    equal([savedTool('A').rating, stars(app, 'A'), names(app)], [1, 1, ['B', 'A']], 'changed');
    await edit(app, 'A', { rating: '' });
    equal([savedTool('A').rating, stars(app, 'A'), statistics(app)], [null, 0, ['2', '1', '2.0', '1']], 'cleared');
    noErrors(app);
  },
  async '隐藏的工具默认不显示，切换后可以看到并重新显示'() {
    const app = await openTools([tool('A'), tool('B')]);
    await press(app, 'visibility', 'A');
    equal([savedTool('A').visible, names(app), statistics(app)[0]], [false, ['B'], '2'], 'hidden');
    await press(app, 'toggle-hidden');
    equal(names(app), ['A', 'B'], 'all');
    equal(row(app, 'A').querySelector('[data-ai="visibility"]').textContent, '显示', 'button');
    await edit(app, 'A', { note: 'N' });
    equal(savedTool('A').visible, false, 'editing keeps it hidden');
    await press(app, 'visibility', 'A');
    await press(app, 'toggle-hidden');
    equal([savedTool('A').visible, names(app)], [true, ['A', 'B']], 'shown again');
    noErrors(app);
  },
  async '取消和 Esc 关闭窗口时不保存'() {
    const app = await openTools(library([tool('A')]));
    const before = stored();
    for (const close of [() => press(app, 'close'), () => app.click(DIALOG + ' .aiwm-dialog-actions [data-ai="close"]'), async () => app.$(DIALOG).close()]) {
      await press(app, 'edit-tool', 'A');
      fillIn(app, { shortName: 'X' });
      await close();
      equal([app.$(DIALOG).open, stored() === before, names(app)], [false, true, ['A']], 'closed');
    }
    noErrors(app);
  }
};
