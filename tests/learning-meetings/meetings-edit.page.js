// Adding, editing, deleting, filters and texts. Run as a part of learning-meetings.page.js.
import { stopSaving } from '../shared/app.js';
import { check, contains, equal, noErrors } from '../shared/check.js';
import { dayInJapan as day } from '../shared/data.js';
import {
  add, card, chooseImportFile, FEE, fillIn, filter, FORM, FORMAT, importError, KEY, meeting, message, OPEN, openMeetings, press, preview, previewed, REGION,
  ROOT, saved, savedTitles, sections, stored, titles
} from './meetings-helpers.js';

const values = app => Object.fromEntries(new app.page.FormData(app.$(FORM)));
const FILLED = {
  title: 'NEW', startDate: '2030-05-01', startTime: '10:00', endDate: '2030-05-02', endTime: '12:30', region: 'yokohama', format: 'hybrid',
  location: 'PLACE', cost: '1,000円', feeType: 'unknown', reminderMinutes: '30', url: 'https://example.com/a?b=1', description: 'LINE 1'
};
const CHINESE = /[\u3400-\u9fff]/;
const SIMPLIFIED = /[这们议开时东线录编删导请选择还闭际览换费类结读复备链网页无预]/; // characters that Japanese does not use

export const tests = {
  async '新增：全部内容都保存并显示，编辑时原样回填'() {
    const app = await openMeetings();
    contains(app.text(ROOT), '还没有会议', 'empty list');
    await add(app, FILLED);
    const [entry] = saved();
    const { id, createdAt, updatedAt, ...rest } = entry;
    equal(rest, { title: 'NEW', startDate: '2030-05-01', startTime: '10:00', endDate: '2030-05-02', endTime: '12:30', location: 'PLACE', cost: '1,000円', feeType: 'paid', description: 'LINE 1', url: 'https://example.com/a?b=1', region: 'yokohama', format: 'hybrid', reminderMinutes: 30 }, 'saved');
    check(id.startsWith('lm-') && createdAt && updatedAt, 'id and times', entry);
    equal([message(app), titles(app)], ['已保存。', ['NEW']], 'list');
    for (const part of ['横滨', '线上线下', '有料', '2030-05-01 – 2030-05-02 10:00–12:30', 'PLACE', '1,000円', 'LINE 1']) contains(card(app, 'NEW').textContent, part, 'shown');
    await press(app, '编辑', card(app, 'NEW'));
    equal(values(app), { ...FILLED, feeType: 'paid' }, 'form');
    noErrors(app);
  },
  async '编辑：只改这一条，编号和新增时间不变；取消时不保存'() {
    const app = await openMeetings([meeting('A', { location: 'P' }), meeting('B')]);
    await press(app, '编辑', card(app, 'A'));
    fillIn(app, { title: 'NOT SAVED' });
    await press(app, '取消');
    equal([savedTitles(), titles(app)], [['A', 'B'], ['A', 'B']], 'cancelled');
    await press(app, '编辑', card(app, 'A'));
    fillIn(app, { title: 'A2' });
    await app.submit(FORM);
    const [first, second] = saved();
    equal([first, second], [{ ...meeting('A', { location: 'P' }), title: 'A2', updatedAt: first.updatedAt }, meeting('B')], 'saved');
    check(first.updatedAt > meeting('A').updatedAt, 'time of the change', first.updatedAt);
    noErrors(app);
  },
  async '删除和清空：先确认，取消时不变'() {
    const app = await openMeetings([meeting('A'), meeting('B'), meeting('C')]);
    app.answer = false;
    await press(app, '删除', card(app, 'A'));
    await press(app, '清空');
    equal([savedTitles(), app.questions.length], [['A', 'B', 'C'], 2], 'cancelled');
    contains(app.questions[0], '「A」', 'question names the meeting');
    contains(app.questions[1], '3 条', 'question names the number');
    app.answer = true;
    await press(app, '删除', card(app, 'A'));
    equal([savedTitles(), titles(app), message(app)], [['B', 'C'], ['B', 'C'], '已删除。'], 'deleted');
    await press(app, '清空');
    equal(stored(), '[]', 'cleared');
    contains(app.text(ROOT), '还没有会议', 'empty list');
    await press(app, '清空');
    equal([message(app), app.questions.length], ['当前没有可清空的数据。', 4], 'nothing to clear');
    noErrors(app);
  },
  async '检查失败时说明原因，输入的内容还在'() {
    const app = await openMeetings();
    await press(app, '新增会议');
    for (const [change, reason] of [
      [{ title: '  ' }, '请填写名称'], [{ startDate: '' }, '请填写开始日期'], [{ endDate: '2030-04-30' }, '结束日期不能早于开始日期'],
      [{ startTime: '' }, '请先填写开始时间'], [{ endDate: '', endTime: '09:00' }, '结束时间不能早于开始时间'],
      [{ url: 'javascript:alert(1)' }, '网址'], [{ url: 'not a link' }, '网址'], [{ reminderMinutes: '20000' }, '提醒'], [{ reminderMinutes: '-5' }, '提醒']
    ]) {
      const typed = { ...FILLED, ...change };
      fillIn(app, typed);
      await app.submit(FORM);
      check(app.$(FORM), 'refused: ' + JSON.stringify(change));
      contains(message(app), reason, 'reason');
      equal(values(app), typed, 'input is kept');
      equal(stored(), null, 'nothing is saved');
    }
    fillIn(app, { ...FILLED, endDate: '2030-05-02', endTime: '09:00' });
    await app.submit(FORM);
    equal(savedTitles(), ['NEW'], 'an earlier time on the next day is fine');
    noErrors(app);
  },
  async '没有写 https 的网址会补上；提醒可以留空，表示不提醒'() {
    const app = await openMeetings();
    await add(app, { title: 'A', startDate: day(1), url: 'example.com/event?id=1', reminderMinutes: '' });
    equal([saved()[0].url, saved()[0].reminderMinutes], ['https://example.com/event?id=1', 0], 'saved');
    equal(card(app, 'A').querySelector('a').href, 'https://example.com/event?id=1', 'link');
  },
  async '保存失败时，数据和输入都不变，之后可以再次保存'() {
    const app = await openMeetings([meeting('A'), meeting('B')]);
    const before = stored(), allowSaving = stopSaving(app);
    await press(app, '删除', card(app, 'A'));
    contains(message(app), '保存失败', 'delete');
    await press(app, '清空');
    contains(message(app), '保存失败', 'clear');
    equal([titles(app), stored()], [['A', 'B'], before], 'still there');
    await press(app, '编辑', card(app, 'A'));
    fillIn(app, { title: 'A2' });
    await app.submit(FORM);
    contains(message(app), '保存失败', 'edit');
    equal([app.$(FORM).elements.title.value, stored()], ['A2', before], 'input and data');
    allowSaving();
    await app.submit(FORM);
    equal([savedTitles(), titles(app)], [['A2', 'B'], ['A2', 'B']], 'saved later');
  },
  async '从一开始就不能保存时，新增的输入还在'() {
    const app = await openMeetings(undefined, { refuseSaving: key => key === KEY });
    await add(app, FILLED);
    contains(message(app), '保存失败', 'message');
    equal([values(app), stored()], [FILLED, null], 'input and data');
  },
  async '按日本日期分为即将举行和已结束，并按时间排列'() {
    const app = await openMeetings([
      meeting('LATER', { startDate: day(5) }), meeting('OLD', { startDate: day(-9) }), meeting('TODAY-15', { startDate: day(0), startTime: '15:00' }), meeting('TODAY-9', { startDate: day(0), startTime: '09:00' }),
      meeting('YESTERDAY', { startDate: day(-1) }), meeting('RUNNING', { startDate: day(-2), endDate: day(0) }), meeting('ENDED', { startDate: day(-4), endDate: day(-1) })
    ]);
    equal(sections(app), { '即将举行（4）': ['RUNNING', 'TODAY-9', 'TODAY-15', 'LATER'], '已结束（3）': ['YESTERDAY', 'ENDED', 'OLD'] }, 'sections');
    noErrors(app);
  },
  async '筛选：线上或线下、费用、地区可以组合，混合形式两边都出现'() {
    const app = await openMeetings([
      meeting('OFF', { feeType: 'free' }), meeting('LIVE', { format: 'live', region: 'online', feeType: 'paid' }), meeting('REC', { format: 'recorded', region: 'online' }),
      meeting('HYB', { format: 'hybrid', region: 'yokohama', feeType: 'free' })
    ]);
    const shown = () => titles(app).sort();
    await filter(app, FORMAT, 'online');
    equal([shown(), app.text('.lm-filter-count')], [['HYB', 'LIVE', 'REC'], '显示 3 / 4 条'], 'online');
    await filter(app, FORMAT, 'offline');
    equal(shown(), ['HYB', 'OFF'], 'in person');
    await filter(app, REGION, 'yokohama');
    equal(shown(), ['HYB'], 'and Yokohama');
    await filter(app, FEE, 'paid');
    contains(app.text(ROOT), '没有符合筛选条件的会议', 'nothing');
    await filter(app, FORMAT, 'all');
    await filter(app, REGION, 'all');
    equal(shown(), ['LIVE'], 'paid');
    await filter(app, FEE, 'free');
    equal(shown(), ['HYB', 'OFF'], 'free');
    await filter(app, REGION, 'tokyo');
    equal(shown(), ['OFF'], 'free in Tokyo');
    equal(savedTitles().length, 4, 'filters change no data');
    await press(app, '清空');
    contains(app.questions[0], '4 条', 'clearing names all meetings, not only the ones shown');
  },
  async '切换语言时保留表单和粘贴的内容'() {
    const app = await openMeetings();
    await press(app, '新增会议');
    fillIn(app, FILLED);
    await app.language('en');
    equal(values(app), FILLED, 'form');
    await app.click('#workspace-plan');
    await app.click(OPEN);
    await app.click(app.$$(ROOT + ' .lm-toolbar button')[1]);
    await app.type('.lm-paste', '[{"title":"P"}]');
    await app.type('#meeting-input-text', 'SOURCE');
    await app.language('ja');
    equal([app.$('.lm-paste').value, app.$('#meeting-input-text').value], ['[{"title":"P"}]', 'SOURCE'], 'pasted text');
    noErrors(app);
  },
  async '用户填写的内容不被自动翻译'() {
    // Each text is also a text of the app, in Chinese, English or Japanese.
    const own = { location: '编辑', cost: 'Delete', description: '保存' };
    const app = await openMeetings([meeting('Work', own), meeting('刷新'), meeting('削除')]);
    for (const [language, question] of [['zh', '确定删除「Work」吗？'], ['en', 'Delete "Work"?'], ['ja', '「Work」を削除しますか？']]) {
      await app.language(language);
      equal(titles(app).sort(), ['Work', '刷新', '削除'].sort(), language + ' titles');
      equal([...card(app, 'Work').querySelectorAll('.lm-meta, .lm-desc')].map(line => line.textContent), ['📍 编辑', '💴 Delete', '保存'], language + ' texts');
      await app.click([...card(app, 'Work').querySelectorAll('button')][1]);
      equal([app.$(FORM).elements.title.value, app.$(FORM).elements.description.value], ['Work', '保存'], language + ' form');
      await app.click(FORM + ' .dialog-actions button');
      equal(app.page.PlannerI18n.t(question), question, language + ' question before deleting');
      app.answer = false;
      await app.click(card(app, 'Work').querySelector('.lm-danger'));
      equal(app.questions.at(-1), question, language + ' question');
    }
    noErrors(app);
  },
  async '英文和日文界面没有残留中文'() {
    const all = [
      meeting('A', { feeType: 'free' }), meeting('B', { format: 'live', region: 'online', feeType: 'paid' }), meeting('C', { format: 'recorded', region: 'other', startDate: day(-9) }), meeting('D', { format: 'hybrid', region: 'yokohama' })
    ];
    const app = await openMeetings(all);
    const wrong = [], label = { en: 'Import JSON', ja: 'JSON ファイル' };
    const look = (language, place, extra = []) => {
      const area = app.$('#learning-meetings-workspace');
      const walker = app.doc.createTreeWalker(area, app.page.NodeFilter.SHOW_TEXT), texts = [app.doc.title, ...extra];
      while (walker.nextNode()) texts.push(walker.currentNode.nodeValue);
      for (const element of [area, ...area.querySelectorAll('*')]) for (const name of ['aria-label', 'placeholder', 'title']) texts.push(element.getAttribute(name) || '');
      texts.filter(text => (language === 'en' ? CHINESE : SIMPLIFIED).test(text)).forEach(text => wrong.push(language + ' ' + place + ': ' + text));
    };
    for (const language of ['en', 'ja']) {
      await app.language('zh');
      await press(app, '编辑', card(app, 'A'));
      fillIn(app, { title: '' });
      await app.submit(FORM); // a message is shown while the language changes
      await app.language(language);
      look(language, 'form with a message');
      for (const change of [{ title: 'A', startDate: '' }, { startDate: day(3), endDate: day(1) }, { endDate: '', endTime: '10:00' }, { startTime: '11:00' }, { startTime: '', endTime: '', url: 'a b' }, { url: '', reminderMinutes: '-1' }]) {
        fillIn(app, change);
        await app.submit(FORM);
        look(language, 'check');
      }
      await app.click(FORM + ' .dialog-actions button');
      look(language, 'list');
      await app.click(ROOT + ' .lm-toolbar .primary');
      look(language, 'new meeting');
      await app.click(FORM + ' .dialog-actions button');
      await app.click(app.$$(ROOT + ' .lm-toolbar button')[1]);
      look(language, 'import');
      const show = () => app.click(app.$$(ROOT + ' .dialog-actions button')[1]);
      for (const text of ['{', '{}', '[{"title":"X"}]', JSON.stringify([{ title: 'X', start_date: day(0) }])]) {
        await app.type('.lm-paste', text);
        await show();
        look(language, 'preview of ' + text);
      }
      await app.click(app.$$(ROOT + ' .dialog-actions button')[0]);
      app.answer = false;
      await app.click('#btn-clear-meetings');
      look(language, 'question', [app.questions.at(-1)]);
    }
    for (const language of ['en', 'ja']) {
      const broken = await openMeetings('{broken', { storage: { 'personal-planner:language:v1': language } });
      const read = broken.text('#learning-meetings-workspace') + broken.doc.title;
      if ((language === 'en' ? CHINESE : SIMPLIFIED).test(read)) wrong.push(language + ' damaged: ' + read);
      await chooseImportFile(broken, '[]', label[language]);
      await broken.click(broken.$$(ROOT + ' .dialog-actions button')[0]);
      const back = broken.text(ROOT);
      if ((language === 'en' ? CHINESE : SIMPLIFIED).test(back)) wrong.push(language + ' damaged, back: ' + back);
    }
    equal([...new Set(wrong)], [], 'Chinese texts');
  },
  async '已显示的提示也随语言改变'() {
    const app = await openMeetings();
    await add(app, { title: 'A', startDate: day(1) });
    await app.language('en');
    equal(message(app), 'Saved.', 'message');
    await app.language('zh');
    await preview(app, '{}');
    equal([previewed(app), importError(app)], [[], 'JSON 必须是数组。'], 'Chinese');
    await app.language('ja');
    equal(importError(app), 'JSON は配列である必要があります。', 'import error');
  },
  async '用户填写的 HTML 只作为文字显示'() {
    const html = '<img src=x onerror="window.hacked=1">';
    const app = await openMeetings([meeting('A', { title: html, location: html, cost: html, description: html })]);
    equal([titles(app), app.$$(ROOT + ' img').length, app.page.hacked], [[html], 0, undefined], 'text only');
    await preview(app, [{ title: html + '2', start_date: day(0) }]);
    equal([app.$$(ROOT + ' img').length, app.page.hacked], [0, undefined], 'preview');
  }
};
