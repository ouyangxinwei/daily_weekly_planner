// Study content: editing, lists and the home page. Run as a part of language-learning.page.js.
import { check, contains, equal, noErrors } from '../shared/check.js';
import { card, fillIn, item, note, openItem, openLanguage, press, record, ROOT, saved, savedItem, showTab, stopSaving, titles, toast, workspace } from './language-helpers.js';

const many = count => Array.from({ length: count }, (_, index) => item('W' + String(index + 1).padStart(2, '0')));
const filter = (app, name, value) => app.type('[data-filter="' + name + '"]', value, name === 'q' ? 'input' : 'change');

export const tests = {
  async '新增：保存填写的内容，并显示在学习内容中'() {
    const app = await openLanguage();
    await press(app, ROOT, '新增学习内容');
    fillIn(app, {
      'lw-title': ' apple ', 'lw-lang': '日语', 'lw-type': 'question', 'lw-unit': 'U1', 'lw-level': 'N1', 'lw-category': 'C1',
      'lw-prompt': 'P1', 'lw-answer': 'A1', 'lw-options': 'one\n\n two ', 'lw-notes': 'E1'
    });
    await app.submit('#lw-form');
    const { id, createdAt, updatedAt, ...rest } = savedItem('apple');
    check(id && createdAt && createdAt === updatedAt, 'id and times', { id, createdAt, updatedAt });
    equal(rest, {
      title: 'apple', language: '日语', type: 'question', unit: 'U1', level: 'N1', category: 'C1', prompt: 'P1', answer: 'A1',
      options: ['one', 'two'], notes: 'E1', status: 'not_started', lastStudiedAt: null
    }, 'saved');
    equal([titles(app), app.$('#lw-editor').open, saved().records], [['apple'], false, []], 'shown, without a study record');
    await press(app, ROOT, '新增学习内容');
    equal([app.$('#lw-title').value, app.$('#lw-lang').value], ['', '英语'], 'the next one starts empty');
    app.$('#lw-form').noValidate = true;
    fillIn(app, { 'lw-title': '  ' });
    await app.submit('#lw-form');
    equal([saved().items.length, app.$('#lw-editor').open], [1, true], 'nothing is saved without a name');
    noErrors(app);
  },
  async '编辑：学习状态和窗口中没有的内容不变'() {
    const old = item('A', { language: '法语', status: 'review', lastStudiedAt: '2026-12-02T00:00:00.000Z', options: ['', 'line 1\nline 2'], extra: { keep: 1 } });
    const app = await openLanguage(workspace([old, item('B')]));
    await press(app, card(app, 'A'), '编辑');
    equal([app.$('#lw-title').value, app.$('#lw-lang').value], ['A', '法语'], 'the window shows the item');
    fillIn(app, { 'lw-title': 'A2' });
    await app.submit('#lw-form');
    const { updatedAt, ...rest } = savedItem('A2');
    const { updatedAt: before, ...expected } = { ...old, title: 'A2' };
    equal(rest, { ...rest, ...expected }, 'everything else is kept');
    check(updatedAt > before, 'time of the change', updatedAt);
    equal([saved().items.length, saved().records], [2, []], 'no new item and no study record');
    await press(app, card(app, 'A2'), '编辑');
    fillIn(app, { 'lw-options': 'x\ny' });
    await app.submit('#lw-form');
    equal(savedItem('A2').options, ['x', 'y'], 'changed options are saved');
  },
  async '保存失败时，窗口和输入保留，原数据不变'() {
    const app = await openLanguage(workspace([item('A')]));
    const before = saved();
    const allowSaving = stopSaving(app);
    await press(app, card(app, 'A'), '编辑');
    fillIn(app, { 'lw-title': 'A2' });
    await app.submit('#lw-form');
    equal([app.$('#lw-editor').open, app.$('#lw-title').value, saved()], [true, 'A2', before], 'after the failure');
    contains(toast(app), '保存失败', 'message');
    await press(app, '#lw-editor', '取消');
    await press(app, card(app, 'A'), '删除');
    equal([titles(app), saved()], [['A'], before], 'a failed deletion');
    allowSaving();
    await showTab(app, 'content');
    equal([titles(app), saved()], [['A'], before], 'nothing of it is saved later');
  },
  async '删除：先确认；学习记录和笔记保留'() {
    const data = workspace([item('A'), item('B', { status: 'learning' })], { records: [record('B')], notes: [note('N', 'B')] });
    const app = await openLanguage(data);
    app.answer = false;
    await press(app, card(app, 'B'), '删除');
    contains(app.questions.at(-1), 'B', 'the question names the item');
    equal(saved().items.length, 2, 'kept when the answer is no');
    app.answer = true;
    await openItem(app, 'B');
    await press(app, '.lw-detail', '删除');
    equal(titles(app), ['A'], 'back in the list');
    equal([saved().records, saved().notes], [data.records, data.notes], 'records and notes');
    noErrors(app);
  },
  async '搜索、筛选和排序'() {
    const app = await openLanguage(workspace([
      item('b', { unit: 'U1', answer: 'Needle', lastStudiedAt: '2026-12-05T00:00:00.000Z', status: 'review' }),
      item('c', { unit: 'U2', type: 'grammar', updatedAt: '2026-12-20T00:00:00.000Z' }),
      item('a', { language: '日语', status: 'mastered', lastStudiedAt: '2026-12-06T00:00:00.000Z' })
    ]));
    equal(titles(app), ['a', 'b', 'c'], 'studied last comes first');
    for (const [sort, order] of [['title', ['a', 'b', 'c']], ['created', ['a', 'c', 'b']], ['updated', ['c', 'a', 'b']]]) {
      await filter(app, 'sort', sort);
      equal(titles(app), order, 'sorted by ' + sort);
    }
    for (const [name, value, found] of [
      ['q', 'nEEdle', ['b']], ['q', 'nothing', []], ['lang', '日语', ['a']], ['type', 'grammar', ['c']],
      ['unit', 'U1', ['b']], ['unit', '__none__', ['a']], ['status', 'mastered', ['a']]
    ]) {
      await filter(app, name, value);
      equal(titles(app), found, name + ' = ' + value);
      if (!found.length) contains(app.text('#lw-card-list'), '没有符合条件的内容', 'message');
      await filter(app, name, '');
    }
    await filter(app, 'unit', 'U2');
    await filter(app, 'lang', '日语');
    equal([titles(app), app.$('[data-filter="unit"]').value], [['a'], ''], 'a unit that no longer exists is not used');
    noErrors(app);
  },
  async '每页 10 条；搜索回到第一页；删除最后一页的内容后仍显示列表'() {
    const app = await openLanguage(workspace(many(21)));
    await filter(app, 'sort', 'title');
    equal([titles(app).length, app.text('.lw-page-info')], [10, '1 / 3'], 'first page');
    check(app.button('.lw-pagination', '上一页').disabled, 'no page before');
    await press(app, '.lw-pagination', '3');
    equal([titles(app), app.button('.lw-pagination', '下一页').disabled], [['W21'], true], 'last page');
    await press(app, card(app, 'W21'), '删除');
    equal([titles(app)[0], app.text('.lw-page-info')], ['W11', '2 / 2'], 'the page before');
    await filter(app, 'q', 'w0');
    equal([titles(app)[0], titles(app).length, app.$('.lw-pagination')], ['W01', 9, null], 'search');
  },
  async '学习首页：各状态的数量和最近学习的 4 条'() {
    const at = day => '2026-12-0' + day + 'T00:00:00.000Z';
    const statuses = ['learning', 'completed', 'review', 'mastered', 'mastered'];
    const app = await openLanguage(workspace(statuses.map((status, index) => item('H' + index, { status, lastStudiedAt: at(index + 1) })), { settings: { activeTab: 'home' } }));
    equal(app.$$('.lw-stats strong').map(number => number.textContent), ['5', '0', '1', '1', '1', '2'], 'numbers');
    equal(titles(app), ['H4', 'H3', 'H2', 'H1'], 'studied last');
  },
  async '界面始终是中文，用户填写的内容不被自动翻译'() {
    // Each text is also a text of the app, in Chinese, English or Japanese.
    const texts = { unit: '工作', level: 'Edit', category: '保存', prompt: '编辑', answer: 'Delete', notes: '削除', options: ['Save', '完了'] };
    const app = await openLanguage(workspace([item('Work', texts), item('刷新', { status: 'review' })], { notes: [note('Refresh', 'Work'), note('编辑', 'Work')], records: [record('Work')] }));
    for (const language of ['zh', 'en', 'ja']) {
      await app.language(language);
      await showTab(app, 'content');
      equal(titles(app).sort(), ['Work', '刷新'], language + ' names');
      const shown = card(app, 'Work');
      equal([shown.querySelector('.lw-tags').textContent, shown.querySelector('p').textContent], ['单元：工作难度：Edit', '编辑'], language + ' card');
      equal([...shown.querySelectorAll('button')].map(button => button.textContent), ['学习', '编辑', '删除'], language + ' buttons');
      equal([...app.$('[data-filter="unit"]').options].map(option => option.textContent), ['全部单元', '工作', '未分单元'], language + ' unit filter');
      await openItem(app, 'Work');
      equal(app.$$('.lw-options div').map(option => option.textContent), ['Save', '完了'], language + ' options');
      equal([app.text('.lw-detail-title'), app.text('.lw-question'), ...app.$$('.lw-answer p').map(text => text.textContent)], ['Work', '编辑', 'Delete', '削除'], language + ' details');
      equal(app.$$('.lw-note p').map(text => text.textContent), ['编辑', 'Refresh'], language + ' notes');
      await showTab(app, 'records');
      equal(app.$$('.lw-records strong').at(-1).textContent, 'Work', language + ' records');
      await showTab(app, 'mistakes');
      equal(titles(app), ['刷新'], language + ' mistakes');
      const question = '确定删除学习内容「Work」？相关学习记录和笔记会保留。';
      equal(app.page.PlannerI18n.t(question), question, language + ' question before deleting');
    }
    noErrors(app);
  },
  async '用户填写的 HTML 只作为文字显示'() {
    const html = '<img src=x onerror="throw 1">';
    const app = await openLanguage(workspace([item(html, { id: '"><b>', unit: html, level: html, category: html, prompt: html, answer: html, notes: html, options: [html], language: html })], { notes: [note(html, '', { itemId: '"><b>' })] }));
    equal(titles(app), [html], 'list');
    await openItem(app, html);
    equal([app.$(ROOT + ' #lw-view img'), app.text('.lw-note p')], [null, html], 'details');
    noErrors(app);
  }
};
