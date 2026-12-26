// Study actions, practice, mistakes, records and notes. Run as a part of language-learning.page.js.
import { check, contains, equal, noErrors } from '../shared/check.js';
import { item, note, openItem, openLanguage, press, record, ROOT, saved, savedItem, showTab, stopSaving, titles, toast, workspace } from './language-helpers.js';

const on = tab => ({ settings: { activeTab: tab } });
const actions = () => saved().records.map(entry => [entry.title, entry.action, entry.status]);

export const tests = {
  async '首次打开变为“学习中”，四种学习操作改变状态并各记录一次'() {
    const app = await openLanguage(workspace([item('A')]));
    await openItem(app, 'A');
    equal(actions(), [['A', 'start', 'learning']], 'opened');
    await press(app, '.lw-detail', '返回');
    await openItem(app, 'A');
    equal(actions().length, 1, 'opening it again adds nothing');
    for (const [label, action, status] of [
      ['完成本次学习', 'complete', 'completed'], ['需要复习', 'review', 'review'], ['我已掌握', 'master', 'mastered'], ['重新学习', 'relearn', 'learning']
    ]) {
      await press(app, '.lw-detail', label);
      const last = saved().records.at(-1);
      equal([savedItem('A').status, savedItem('A').lastStudiedAt, last.action, last.status, last.itemId], [status, last.at, action, status, 'id-A'], label);
    }
    equal(saved().records.length, 5, 'one record for each');
    noErrors(app);
  },
  async '学习操作保存失败时，状态和记录都不变'() {
    const app = await openLanguage(workspace([item('A', { status: 'learning' })]));
    await openItem(app, 'A');
    const before = saved();
    const allowSaving = stopSaving(app);
    await press(app, '.lw-detail', '我已掌握');
    contains(toast(app), '保存失败', 'message');
    allowSaving();
    await showTab(app, 'records');
    equal([app.$$('.lw-records strong').length, saved().items, saved().records], [0, before.items, []], 'unchanged');
  },
  async '练习中心：先抽需要复习的，不抽已掌握的'() {
    const app = await openLanguage(workspace([item('NEW'), item('REVIEW', { status: 'review' }), item('MASTERED', { status: 'mastered' })], on('home')));
    for (let round = 0; round < 5; round++) {
      await showTab(app, 'practice');
      equal(app.text('.lw-quiz h4'), 'REVIEW', 'drawn first');
      await showTab(app, 'home');
    }
    await showTab(app, 'practice');
    await press(app, '.lw-quiz', '我已掌握');
    equal([app.text('.lw-quiz h4'), savedItem('NEW').status], ['NEW', 'learning'], 'then the others');
    await press(app, '.lw-quiz', '我已掌握');
    contains(app.text(ROOT), '所有内容都已标记掌握', 'nothing left');
    noErrors(app);
  },
  async '练习中心：再次显示同一题时不增加记录'() {
    const app = await openLanguage(workspace([item('A', { answer: 'ANSWER' }), item('B'), item('C')], on('practice')));
    const drawn = app.text('.lw-quiz h4');
    equal(actions(), [[drawn, 'start', 'learning']], 'drawn once');
    await press(app, '.lw-quiz', '显示释义');
    check(app.$('.lw-answer.visible'), 'the answer is shown');
    await app.click('#workspace-plan');
    await app.click('#workspace-language');
    equal([app.text('.lw-quiz h4'), saved().records.length], [drawn, 1], 'the same question after coming back');
  },
  async '错题管理只显示需要复习的内容，每页 10 条'() {
    const app = await openLanguage(workspace([...Array.from({ length: 11 }, (_, index) => item('R' + index, { status: 'review' })), item('OTHER')], on('mistakes')));
    equal([titles(app).length, app.text('.lw-count')], [10, '11 条'], 'first page');
    await press(app, '.lw-pagination', '下一页');
    const [last] = titles(app);
    await openItem(app, last);
    await press(app, '.lw-detail', '完成本次学习');
    await press(app, '.lw-detail', '返回');
    equal([titles(app).length, titles(app).includes(last), app.text('.lw-count')], [10, false, '10 条'], 'after studying');
  },
  async '学习记录：新的在前，每页 10 条，内容删除后仍显示'() {
    const app = await openLanguage(workspace([], { records: Array.from({ length: 12 }, (_, index) => record('R' + index)), ...on('records') }));
    const shown = () => app.$$('.lw-records strong').map(title => title.textContent);
    equal([shown()[0], shown().length], ['R11', 10], 'first page');
    contains(app.text('.lw-records small'), '英语 · 词汇 · 开始学习 → 学习中', 'details');
    await press(app, '.lw-pagination', '下一页');
    equal(shown(), ['R1', 'R0'], 'second page');
  },
  async '笔记：新增、修改、删除，只属于这一条内容'() {
    const app = await openLanguage(workspace([item('A'), item('B')], { notes: [note('OF-B', 'B')] }));
    const shown = () => app.$$('.lw-note p').map(text => text.textContent);
    await openItem(app, 'A');
    equal(shown(), [], 'notes of other items are not shown');
    await app.submit('.lw-note-form');
    contains(toast(app), '请先填写', 'an empty note is refused');
    app.$('#lw-note-new').value = ' N1 ';
    await app.submit('.lw-note-form');
    equal([shown(), app.$('#lw-note-new').value, saved().notes.at(-1).itemId], [['N1'], '', 'id-A'], 'added');
    await press(app, '.lw-note-list', '编辑');
    app.$('#lw-note-edit').value = ' ';
    await app.submit('[data-form="note-edit"]');
    equal([saved().notes.at(-1).text, Boolean(app.$('#lw-note-edit'))], ['N1', true], 'an empty text is refused');
    app.$('#lw-note-edit').value = 'N2';
    await app.submit('[data-form="note-edit"]');
    equal([shown(), saved().notes.length], [['N2'], 2], 'changed');
    app.answer = false;
    await press(app, '.lw-note-list', '删除');
    equal(shown(), ['N2'], 'kept when the answer is no');
    app.answer = true;
    await press(app, '.lw-note-list', '删除');
    equal([shown(), saved().notes.map(entry => entry.text)], [[], ['OF-B']], 'deleted');
    noErrors(app);
  },
  async '写到一半的笔记，在学习操作和切换工作区后仍在'() {
    const app = await openLanguage(workspace([item('A'), item('B')], { notes: [note('OLD', 'A')] }));
    await openItem(app, 'A');
    app.$('#lw-note-new').value = 'HALF';
    await press(app, '.lw-note-list', '编辑');
    app.$('#lw-note-edit').value = 'CHANGED';
    await press(app, '.lw-detail', '显示释义');
    await press(app, '.lw-detail', '完成本次学习');
    await app.click('#workspace-plan');
    await app.click('#workspace-language');
    equal([app.$('#lw-note-new').value, app.$('#lw-note-edit').value], ['HALF', 'CHANGED'], 'both texts');
    await press(app, '.lw-note-list', '取消');
    await press(app, '.lw-note-list', '编辑');
    equal(app.$('#lw-note-edit').value, 'OLD', 'cancelled changes are gone');
    await press(app, '.lw-detail', '返回');
    await openItem(app, 'B');
    equal(app.$('#lw-note-new').value, '', 'not shown for another item');
  }
};
