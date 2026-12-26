// Adding, changing and deleting entries. Run as a part of diary.page.js.
import { wait } from '../shared/app.js';
import { check, contains, equal, noErrors } from '../shared/check.js';
import { json, offline } from '../shared/fake-cloud.js';
import {
  add, addDays, answerWith, article, cancel, category, edit, entry, fillIn, isOpen, loseAnswer, notJson, openDiary, openEdit, openNew,
  remove, requests, save, stored, storedEntry, storedTitles, status, titles, TODAY, typed
} from './diary-helpers.js';

const FULL = { date: TODAY, title: 'FULL', category: 'tech', tags: 'x，y z', duration_min: '1440', content: 'line 1\nline 2' };
const SAVED = { date: TODAY, title: 'FULL', content: 'line 1\nline 2', category: 'tech', tags: ['x', 'y', 'z'], duration_min: 1440 };
const withoutId = ({ id, ...rest }) => rest;

export const tests = {
  async '新增：默认今天、分类其他；各字段原样保存到云端'() {
    const app = await openDiary();
    await openNew(app);
    equal([typed(app, 'date'), typed(app, 'category')], [TODAY, 'other'], 'defaults');
    fillIn(app, FULL);
    await save(app);
    equal(withoutId(stored(app)[0]), SAVED, 'cloud');
    check(!isOpen(app), 'the form is closed');
    equal(titles(app), ['FULL'], 'shown');
    noErrors(app);
  },
  async '补记过去的日期：保存后跳到那一周；时长 0 和空白都可以'() {
    const app = await openDiary();
    await add(app, { title: 'PAST', date: '2023-03-08', duration_min: '0' });
    equal([titles(app), app.text('[data-days] [data-day="2023-03-08"]').includes('1')], [['PAST'], true], 'the week of that date');
    await add(app, { title: 'NONE', date: '2023-03-08' });
    equal(stored(app).map(row => row.duration_min), [0, null], 'duration');
    noErrors(app);
  },
  async '标题、时长、详情超出范围时不保存，输入保留'() {
    const app = await openDiary();
    const cases = [
      [{ title: '   ' }, '标题'], [{ title: 'a'.repeat(201) }, '200'], [{ title: 'T', duration_min: '1441' }, ''],
      [{ title: 'T', duration_min: '-1' }, ''], [{ title: 'T', duration_min: '1.5' }, ''], [{ title: 'T', content: 'a'.repeat(10001) }, '']
    ];
    for (const [values] of cases) {
      await openNew(app, values);
      await save(app);
      check(isOpen(app), 'the form stays open', values);
      equal(typed(app, 'title'), values.title, 'input kept');
      await cancel(app);
    }
    equal(requests(app, 'create').length, 0, 'nothing sent');
    await add(app, { title: 'a'.repeat(200), duration_min: '1440', content: 'c'.repeat(10000) });
    equal(stored(app).length, 1, 'the limits themselves are accepted');
    noErrors(app);
  },
  async '取消或关闭编辑窗口：云端不变'() {
    const list = [entry('A', { content: 'x' })];
    const app = await openDiary(list);
    await openEdit(app, 'A');
    fillIn(app, { title: 'CHANGED' });
    await cancel(app);
    await openNew(app, { title: 'NEW' });
    await app.click('#diary-dialog .close-btn');
    equal([requests(app, 'update').length, requests(app, 'create').length, storedTitles(app)], [0, 0, ['A']], 'cloud');
    await openNew(app);
    equal(typed(app, 'title'), '', 'a new form is empty');
    noErrors(app);
  },
  async '编辑：填入原来的内容，改后保存同一条'() {
    const app = await openDiary([entry('A', { category: 'life', tags: ['t1', 't2'], duration_min: 30, content: 'body' })]);
    await openEdit(app, 'A');
    contains(app.text('#diary-dialog [data-dialog-title]'), '编辑日记', 'window title');
    equal(['title', 'category', 'tags', 'duration_min', 'content'].map(name => typed(app, name)), ['A', 'life', 't1, t2', '30', 'body'], 'fields');
    fillIn(app, { title: 'B', duration_min: '', tags: '' });
    await save(app);
    equal(withoutId(stored(app)[0]), { date: TODAY, title: 'B', content: 'body', category: 'life', tags: [], duration_min: null }, 'cloud');
    equal([stored(app).length, titles(app)], [1, ['B']], 'one entry');
    noErrors(app);
  },
  async '保存后分类筛选不含这条日记时，改为显示全部，能看到它'() {
    const app = await openDiary([entry('LIFE', { category: 'life' })]);
    await category(app, 'life');
    await add(app, { title: 'TECH', category: 'tech' });
    equal([titles(app).sort(), app.$('[data-category]').value], [['LIFE', 'TECH'], 'all'], 'visible');
    await category(app, 'tech');
    await add(app, { title: 'TECH2', category: 'tech' });
    equal(app.$('[data-category]').value, 'tech', 'kept when it includes the entry');
    noErrors(app);
  },
  async '保存失败：窗口和输入保留，云端不变；重试只有一条'() {
    const app = await openDiary();
    const stop = answerWith(app.cloud, 'planner_diary_create', () => json({ message: 'db down' }, 503));
    await openNew(app, FULL);
    await save(app);
    check(isOpen(app), 'the form stays open');
    equal([typed(app, 'title'), stored(app).length], ['FULL', 0], 'input kept, cloud unchanged');
    stop();
    await save(app);
    equal([storedTitles(app), isOpen(app)], [['FULL'], false], 'saved once');
    noErrors(app);
  },
  async '新增后没有收到回应：再点保存先核对云端，不会出现两条'() {
    const app = await openDiary();
    loseAnswer(app.cloud, 'planner_diary_create');
    await openNew(app, FULL);
    await save(app);
    check(isOpen(app), 'the form stays open');
    app.answer = false; // do not save a second one
    await save(app);
    equal([storedTitles(app), isOpen(app), titles(app)], [['FULL'], false, ['FULL']], 'one entry, shown');
    contains(app.questions.join(), '内容相同', 'asked');
    noErrors(app);
  },
  async '没有收到回应后，仍要再保存一条时可以'() {
    const app = await openDiary();
    loseAnswer(app.cloud, 'planner_diary_create');
    await openNew(app, FULL);
    await save(app);
    await save(app); // confirm() answers yes
    equal(storedTitles(app), ['FULL', 'FULL'], 'two entries');
    noErrors(app);
  },
  async '没有收到回应、云端其实没有保存时：再点保存直接保存'() {
    const app = await openDiary();
    const stop = answerWith(app.cloud, 'planner_diary_create', offline);
    await openNew(app, FULL);
    await save(app);
    stop();
    const questions = app.questions.length;
    await save(app);
    equal([storedTitles(app), app.questions.length], [['FULL'], questions], 'saved without a question');
    noErrors(app);
  },
  async '删除：先确认；取消时不删，确认后云端删除'() {
    const app = await openDiary([entry('A'), entry('B')]);
    app.answer = false;
    await remove(app, 'A');
    equal([requests(app, 'delete').length, storedTitles(app)], [0, ['A', 'B']], 'cancelled');
    app.answer = true;
    await remove(app, 'A');
    equal([storedTitles(app), titles(app)], [['B'], ['B']], 'deleted');
    noErrors(app);
  },
  async '删除失败或回应无法识别时说明，日记还在'() {
    const app = await openDiary([entry('A')]);
    for (const respond of [offline, () => json({ message: 'db down' }, 500), notJson, () => json(null)]) {
      const stop = answerWith(app.cloud, 'planner_diary_delete', respond);
      const before = app.questions.length;
      await remove(app, 'A');
      equal([storedTitles(app), titles(app)], [['A'], ['A']], 'still there');
      check(app.questions.length === before + 2, 'the failure is reported', app.questions.slice(before));
      stop();
    }
    noErrors(app);
  },
  async '删除已在别处删除的日记：说明已经不存在，从列表去掉'() {
    const app = await openDiary([entry('A'), entry('B')]);
    stored(app).splice(0, 1);
    await remove(app, 'A');
    contains(app.questions.join(), '不存在', 'message');
    equal(titles(app), ['B'], 'list');
    noErrors(app);
  },
  async '编辑已在别处删除的日记：说明已经不存在，输入保留，不会新增'() {
    const app = await openDiary([entry('A')]);
    await openEdit(app, 'A');
    fillIn(app, { title: 'CHANGED' });
    stored(app).splice(0, 1);
    await save(app);
    contains(app.questions.join(), '不存在', 'message');
    equal([isOpen(app), typed(app, 'title'), stored(app).length, requests(app, 'create').length], [true, 'CHANGED', 0, 0], 'state');
    noErrors(app);
  },
  async '连点删除只发一次请求'() {
    const app = await openDiary([entry('A')]);
    const held = app.cloud.hold('planner_diary_delete');
    await remove(app, 'A');
    await remove(app, 'A');
    held.release();
    await wait(80);
    equal([requests(app, 'delete').length, app.questions.length], [1, 1], 'asked and sent once');
    noErrors(app);
  },
  async '补记到更早的日期后，原来的周不再有它'() {
    const app = await openDiary([entry('A')]);
    await edit(app, 'A', { date: addDays(TODAY, -30) });
    equal([titles(app), storedEntry(app, 'A').date], [['A'], addDays(TODAY, -30)], 'moved');
    await app.click('[data-today]');
    equal(titles(app), [], 'gone from this week');
    equal(status(app), '', 'status');
    noErrors(app);
  }
};
