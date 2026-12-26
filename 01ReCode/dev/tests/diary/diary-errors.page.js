// Failures, leaving the diary, signing out, late answers and languages. Run as a part of diary.page.js.
import { openApp, wait } from '../shared/app.js';
import { check, contains, equal, noErrors } from '../shared/check.js';
import { json, offline } from '../shared/fake-cloud.js';
import {
  add, answerWith, article, changeAccount, createDiaryCloud, DIALOG, entry, fillIn, inDiary, isOpen, notJson, openDiary, openEdit,
  openNew, OTHER_USER, PAGE, rejected, remove, requests, RPC, save, search, status, stored, titles, toggle, typed, typedKeyword, USER
} from './diary-helpers.js';

const ENTRY_POINTS = ['#module-plan', '#module-work', '#module-memo', '#workspace-language', '#workspace-company', '#workspace-ai', '#workspace-plan'];
const accounts = () => createDiaryCloud({ [USER]: [entry('MINE', { content: 'secret' })], [OTHER_USER]: [entry('THEIRS')] });
const pageText = app => app.text(PAGE) + app.text(DIALOG) + [...app.$(DIALOG).querySelectorAll('input,textarea')].map(field => field.value).join();
// Chinese left in an English or Japanese page. The Japanese one is searched for simplified characters only.
const CHINESE = { en: /[\u4e00-\u9fff]+/, ja: /[这记录标题详删编辑类过时钟请载还没补读视图签继续]/ };

function ownTexts(app) {
  const elements = [app.$(PAGE), app.$(DIALOG)];
  const attributes = elements.flatMap(element => [element, ...element.querySelectorAll('*')])
    .flatMap(element => ['placeholder', 'aria-label', 'title'].map(name => element.getAttribute(name) || ''));
  return elements.map(element => element.textContent).join(' ') + ' ' + attributes.join(' ');
}
const noChinese = (app, language, when) => check(!CHINESE[language].test(ownTexts(app)), when + ' (' + language + '): no Chinese', ownTexts(app).match(CHINESE[language])?.[0]);

export const tests = {
  async '读取失败时说明原因，不显示空白日，可以重试'() {
    const app = await openDiary([entry('A')]);
    const cases = [
      [offline, '连接失败'], [() => rejected('Invalid login credentials'), '账号验证失败'], [() => json({ message: 'x' }, 429), '过于频繁'],
      [() => json({ message: 'relation does not exist' }, 500), '暂时不可用'], [notJson, '格式不正确'], [() => json({}), '格式不正确'],
      [() => json([null]), '格式不正确'], [() => json([{ id: '1' }]), '格式不正确'], [() => rejected('Invalid diary week range'), '拒绝']
    ];
    for (const [respond, reason] of cases) {
      const stop = answerWith(app.cloud, RPC, respond);
      await app.click('[data-today]');
      contains(status(app), reason, 'reason');
      check(!/[a-z]{4}/i.test(status(app)), reason + ': no English original', status(app));
      equal([titles(app), app.text('[data-days]')], [[], ''], reason + ': nothing shown');
      check(app.visible('[data-retry]'), reason + ': can retry');
      stop();
    }
    await app.click('[data-retry]');
    equal([titles(app), status(app), app.visible('[data-retry]')], [['A'], '', false], 'after the retry');
    noErrors(app);
  },
  async '保存时账号错误、请求过多、内容被拒绝：说明原因，输入保留'() {
    const app = await openDiary();
    const cases = [
      [() => rejected('Invalid login credentials'), '账号验证失败'], [() => json({}, 429), '过于频繁'],
      [() => rejected('Title must contain 1 to 200 characters'), '拒绝'], [() => json([{}]), '格式不正确'], [notJson, '格式不正确']
    ];
    for (const [respond, reason] of cases) {
      const stop = answerWith(app.cloud, 'planner_diary_create', respond);
      await openNew(app, { title: 'T' });
      await save(app);
      contains(app.questions.at(-1), reason, 'reason');
      equal([isOpen(app), typed(app, 'title')], [true, 'T'], reason + ': input kept');
      await app.click(DIALOG + ' .close-btn');
      stop();
    }
    equal(stored(app).length, 0, 'cloud');
    noErrors(app);
  },
  async '没有登录时说明要先登录，不发请求'() {
    const app = await openApp({ signedIn: false });
    app.$('#app-shell').hidden = false;
    await app.click('#module-diary');
    contains(status(app), '请先登录', 'status');
    equal(app.cloud.find(RPC).length, 0, 'no request');
    noErrors(app);
  },
  async '登录页面登录后，正在显示的日记重新读取'() {
    const app = await openDiary(accounts());
    await changeAccount(app, OTHER_USER);
    app.page.PlannerAuth.announceSignedIn();
    await wait(150);
    equal([titles(app), status(app)], [['THEIRS'], ''], 'the new account');
    noErrors(app);
  },
  async '与其他分区和工作区之间切换：日记隐藏，再进入时重新读取'() {
    const app = await openDiary([entry('A')]);
    for (const button of ENTRY_POINTS) {
      await app.click(button);
      check(!inDiary(app) && !app.visible(PAGE), 'left by ' + button);
      equal(app.$('#module-diary').getAttribute('aria-pressed'), 'false', button);
      // the other workspaces have no diary button: go back through the planner workspace
      if (button.startsWith('#workspace-')) await app.click('#workspace-plan');
      await app.click('#module-diary');
      check(inDiary(app) && app.visible(PAGE), 'back from ' + button);
    }
    equal(requests(app, 'list_week').length, ENTRY_POINTS.length + 1, 'read on every visit');
    noErrors(app);
  },
  async '从日记打开学习会议再回到日记'() {
    const app = await openDiary([entry('A')]);
    await app.click('#open-learning-meetings');
    check(app.visible('#learning-meetings-workspace'), 'meetings shown');
    await app.click('#module-diary');
    check(!app.visible('#learning-meetings-workspace') && app.visible(PAGE), 'the diary again');
    equal(titles(app), ['A'], 'entries');
    noErrors(app);
  },
  async '登出时编辑窗口关闭，内容从页面中清除'() {
    const app = await openDiary(accounts());
    await toggle(app, 'MINE');
    await search(app, 'MINE');
    await openEdit(app, 'MINE');
    await app.signOut();
    check(!isOpen(app), 'the form is closed');
    check(!/MINE|secret/.test(pageText(app)), 'nothing of the account left', pageText(app));
    equal(typedKeyword(app), '', 'the search field');
    contains(status(app), '请先登录', 'status');
    noErrors(app);
  },
  async '在其他分区登出后换账号：看不到前一个账号的内容'() {
    const app = await openDiary(accounts());
    await openEdit(app, 'MINE');
    await app.click(DIALOG + ' .close-btn');
    await app.click('#module-plan');
    await changeAccount(app, OTHER_USER);
    check(!/MINE|secret/.test(pageText(app)), 'cleared at sign-out', pageText(app));
    const reading = app.cloud.hold('list_week');
    await app.click('#module-diary');
    check(!/MINE|secret/.test(pageText(app)), 'nothing old while reading', pageText(app));
    reading.release();
    await wait(80);
    equal(titles(app), ['THEIRS'], 'the new account');
    noErrors(app);
  },
  async '读取中换账号：迟到的回应不显示'() {
    const app = await openDiary(accounts());
    const late = app.cloud.hold('list_week');
    await app.click('[data-today]');
    await changeAccount(app, OTHER_USER);
    await app.click('#module-diary');
    late.release();
    await wait(80);
    equal(titles(app), ['THEIRS'], 'the new account');
    noErrors(app);
  },
  async '保存或删除中换账号：迟到的结果不弹提示、不跳转、不重新读取'() {
    for (const [method, respond] of [['create', null], ['create', offline], ['delete', null], ['delete', offline]]) {
      const app = await openDiary(accounts());
      const held = app.cloud.hold('planner_diary_' + method);
      if (respond) app.cloud.on('planner_diary_' + method, async () => { await gate; return respond(); });
      let release;
      const gate = new Promise(resolve => { release = resolve; });
      if (method === 'create') { await openNew(app, { title: 'OLD', date: '2020-01-01' }); await save(app); }
      else await remove(app, 'MINE');
      await changeAccount(app, OTHER_USER);
      await app.click('#module-diary');
      const before = [app.questions.length, app.cloud.find(RPC).length];
      release();
      held.release();
      await wait(150);
      equal([app.questions.length, app.cloud.find(RPC).length, titles(app)], [...before, ['THEIRS']], method + ' ' + (respond ? 'failed' : 'succeeded'));
      noErrors(app);
    }
  },
  async '离开日记后保存成功：不提示、不读取；失败时仍说明'() {
    const app = await openDiary();
    const held = app.cloud.hold('planner_diary_create');
    await openNew(app, { title: 'LATER' });
    await save(app);
    await app.click(DIALOG + ' .close-btn');
    await app.click('#module-plan');
    const before = app.cloud.find(RPC).length;
    held.release();
    await wait(150);
    equal([app.questions, app.cloud.find(RPC).length, inDiary(app)], [[], before, false], 'silent');
    await app.click('#module-diary');
    equal(titles(app), ['LATER'], 'shown at the next visit');

    let release;
    const gate = new Promise(resolve => { release = resolve; });
    answerWith(app.cloud, 'planner_diary_create', async () => { await gate; return json({}, 500); });
    await openNew(app, { title: 'LOST' });
    await save(app);
    await app.click(DIALOG + ' .close-btn');
    await app.click('#module-plan');
    release();
    await wait(150);
    contains(app.questions.join(), '暂时不可用', 'the failure is reported');
    noErrors(app);
  },
  async '英文、日文界面：没有残留中文，编辑窗口也跟着改变'() {
    const app = await openDiary([entry('A', { category: 'life', content: '', duration_min: 3 })]);
    await toggle(app, 'A');
    for (const language of ['en', 'ja']) {
      await app.language(language);
      noChinese(app, language, 'week');
      await openEdit(app, 'A');
      noChinese(app, language, 'edit window');
      await app.click(DIALOG + ' .close-btn');
      await search(app, 'none');
      noChinese(app, language, 'no result');
      await app.click('[data-clear]');
      await app.click('[data-mode-day]');
      noChinese(app, language, 'day');
      await app.click('[data-mode-week]');
      const stop = answerWith(app.cloud, RPC, offline);
      await app.click('[data-today]');
      noChinese(app, language, 'failure');
      stop();
      await app.click('[data-today]');
    }
    noErrors(app);
  },
  async '打开的编辑窗口切换语言时标题跟着改变，输入保留'() {
    const app = await openDiary();
    await openNew(app, { title: '记一笔', category: 'life' });
    await app.language('en');
    equal(app.text(DIALOG + ' [data-dialog-title]'), 'Add Entry', 'title');
    equal([typed(app, 'title'), typed(app, 'category')], ['记一笔', 'life'], 'input');
    await app.language('zh');
    equal(app.text(DIALOG + ' [data-dialog-title]'), '记一笔', 'Chinese again');
    noErrors(app);
  },
  async '用户填写的标题、详情和标签不被翻译'() {
    const words = ['计划', 'Life', '删除', '编辑'];
    const app = await openDiary([entry(words[0], { content: words[2], tags: [words[1], words[3]] }), entry(words[1])]);
    for (const language of ['en', 'ja', 'zh']) {
      await app.language(language);
      const item = article(app, words[0]);
      equal([item.querySelector('b').textContent, item.querySelector('p').textContent, [...item.querySelectorAll('.diary-tags span')].map(span => span.textContent)],
        [words[0], words[2], [words[1], words[3]]], language);
      equal(titles(app).includes(words[1]), true, language + ': the other title');
    }
    noErrors(app);
  },
  async '确认和提示的文字按当前语言'() {
    const app = await openDiary([entry('A')]);
    await app.language('en');
    app.answer = false;
    await remove(app, 'A');
    contains(app.questions.at(-1), 'cannot be undone', 'confirm');
    answerWith(app.cloud, 'planner_diary_create', offline);
    await add(app, { title: 'T' });
    check(!/[\u4e00-\u9fff]/.test(app.questions.at(-1)), 'alert in English', app.questions.at(-1));
    noErrors(app);
  }
};
