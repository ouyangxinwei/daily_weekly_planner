// Week, day and search views. Run as a part of diary.page.js.
import { wait } from '../shared/app.js';
import { check, contains, equal, noErrors } from '../shared/check.js';
import {
  add, addDays, article, category, createDiaryCloud, dates, dayOfWeek, days, entry, isExpanded, label, MONDAY, openDiary, requests,
  RPC, search, status, TODAY, titles, toggle, typedKeyword, USER
} from './diary-helpers.js';

const week = start => Array.from({ length: 7 }, (_, index) => addDays(start, index));
const lastRequest = app => app.cloud.find(RPC).at(-1);

export const tests = {
  async '周视图：周一到周日 7 天都显示，空白日写明没有记录'() {
    const app = await openDiary([entry('MON', { date: dayOfWeek(0) }), entry('SUN', { date: dayOfWeek(6) }), entry('BEFORE', { date: addDays(MONDAY, -1) })]);
    equal(dates(app), week(MONDAY), 'days');
    equal(titles(app), ['MON', 'SUN'], 'entries of this week');
    contains(days(app)[1].textContent, '这一天还没有记录', 'a blank day');
    equal(lastRequest(app).body.p_week_end, dayOfWeek(6), 'asked until Sunday');
    noErrors(app);
  },
  async '跨年和跨月的周：7 天连续，记录在各自的日期下'() {
    const app = await openDiary();
    await add(app, { title: 'NEW-YEAR', date: '2025-01-01' });
    equal(dates(app), week('2024-12-30'), 'the week over the new year');
    await add(app, { title: 'LEAP', date: '2024-02-29' });
    equal(dates(app), week('2024-02-26'), 'the week over the end of February in a leap year');
    contains(days(app)[3].textContent, 'LEAP', 'on the 29th');
    noErrors(app);
  },
  async '日视图：点日期标题进入；上一周、下一周到那一周的周一'() {
    const app = await openDiary([entry('WED', { date: dayOfWeek(2) })]);
    await app.click(`[data-day="${dayOfWeek(2)}"]`);
    equal([dates(app), titles(app)], [[dayOfWeek(2)], ['WED']], 'the day');
    contains(label(app), '日视图', 'label');
    await app.click('[data-prev]');
    equal([dates(app), titles(app)], [[addDays(MONDAY, -7)], []], 'a week back');
    await app.click('[data-next]');
    equal(dates(app), [MONDAY], 'and forward again');
    await app.click('[data-today]');
    equal(dates(app), week(MONDAY), 'back to this week');
    await app.click('[data-mode-day]');
    equal(dates(app), [TODAY], 'today');
    noErrors(app);
  },
  async '搜索：标题、详情、标签都能找到，按分类筛选，没有结果时说明'() {
    const app = await openDiary([
      entry('apple one', { date: '2020-01-01', category: 'life' }), entry('B', { content: 'an apple', category: 'tech' }),
      entry('C', { tags: ['apple'], category: 'tech', date: '2021-05-05' }), entry('other')
    ]);
    await search(app, ' Apple ');
    equal(titles(app), ['B', 'C', 'apple one'], 'newest first');
    contains(label(app), '搜索结果', 'label');
    await category(app, 'tech');
    await wait(80);
    equal(titles(app), ['B', 'C'], 'one category');
    equal(lastRequest(app).body.p_category, 'tech', 'filtered by the server');
    await search(app, 'nothing');
    contains(app.text('[data-days]'), '没有找到符合条件的日记', 'no result');
    await app.click('[data-clear]');
    equal(dates(app), week(MONDAY), 'the week view again');
    noErrors(app);
  },
  async '搜索结果超过 50 条时只显示 50 条'() {
    const app = await openDiary(Array.from({ length: 60 }, (_, index) => entry('same ' + index)));
    await search(app, 'same');
    equal(titles(app).length, 50, 'entries');
    noErrors(app);
  },
  async '周视图的分类筛选不重新读取'() {
    const app = await openDiary([entry('LIFE', { category: 'life' }), entry('TECH', { category: 'tech' })]);
    const before = app.cloud.find(RPC).length;
    await category(app, 'life');
    equal(titles(app), ['LIFE'], 'filtered');
    await category(app, 'all');
    equal(titles(app).length, 2, 'all');
    equal(app.cloud.find(RPC).length, before, 'no request');
    noErrors(app);
  },
  async '搜索时点上一周、下一周或回到本周，离开搜索结果'() {
    const app = await openDiary([entry('NOW'), entry('LAST', { date: addDays(MONDAY, -7) })]);
    for (const [button, expected] of [['[data-prev]', ['LAST']], ['[data-next]', ['NOW']], ['[data-today]', ['NOW']]]) {
      await search(app, 'O');
      await app.click(button);
      equal([titles(app), typedKeyword(app)], [expected, ''], button);
    }
    noErrors(app);
  },
  async '快速翻周、切换视图：只采用最后一次请求的结果'() {
    const app = await openDiary([entry('NOW'), entry('OLD', { date: addDays(MONDAY, -14) })]);
    const first = app.cloud.hold('list_week'), search1 = app.cloud.hold('planner_diary_search');
    await app.click('[data-prev]');
    await app.click('[data-prev]');
    equal(titles(app), ['OLD'], 'the second week');
    first.release();
    await wait(80);
    equal([titles(app), status(app)], [['OLD'], ''], 'the first answer is ignored');
    await search(app, 'NOW');
    await app.click('[data-today]');
    search1.release();
    await wait(80);
    equal([titles(app), dates(app)], [['NOW'], week(MONDAY)], 'the late search result is ignored');
    noErrors(app);
  },
  async '读取中说明正在读取，不把还没读到的日期说成空白'() {
    const cloud = createDiaryCloud({ [USER]: [entry('NOW')] });
    const reading = cloud.hold('list_week');
    const app = await openDiary(cloud);
    contains(status(app), '正在读取', 'status');
    check(!app.text('[data-days]').includes('还没有记录'), 'no blank days while reading', app.text('[data-days]'));
    reading.release();
    await wait(80);
    equal([titles(app), status(app)], [['NOW'], ''], 'read');
    const next = app.cloud.hold('list_week');
    await app.click('[data-prev]');
    check(!app.text('[data-days]').includes('还没有记录'), 'not blank before the other week is read', app.text('[data-days]'));
    next.release();
    await wait(80);
    noErrors(app);
  },
  async '展开的详情在切换语言、分类和重新读取后保持展开'() {
    const app = await openDiary([entry('A', { content: 'line 1\nline 2' }), entry('B')]);
    await toggle(app, 'A');
    check(isExpanded(app, 'A') && !isExpanded(app, 'B'), 'only A is open');
    await app.language('en');
    check(isExpanded(app, 'A'), 'after the language');
    await category(app, 'other');
    await app.click('#module-diary');
    check(isExpanded(app, 'A') && !isExpanded(app, 'B'), 'after filtering and reading again');
    equal(article(app, 'A').querySelector('[data-toggle]').getAttribute('aria-expanded'), 'true', 'aria');
    await toggle(app, 'A');
    check(!isExpanded(app, 'A'), 'closed again');
    noErrors(app);
  },
  async '搜索框中还没搜索的文字不会消失'() {
    const app = await openDiary([entry('A')]);
    const kept = async when => equal(typedKeyword(app), 'half typed', when);
    await app.type('#development-diary [data-keyword]', 'half typed');
    await app.language('ja');
    await kept('language');
    await category(app, 'life');
    await kept('category');
    await app.click('#module-diary');
    await kept('reading again');
    noErrors(app);
  }
};
