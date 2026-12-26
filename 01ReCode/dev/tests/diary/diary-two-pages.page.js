// The same entry changed in two places. Run as a part of diary.page.js.
import { check, contains, equal } from '../shared/check.js';
import { offline } from '../shared/fake-cloud.js';
import {
  addDays, answerWith, edit, entry, fillIn, isOpen, openEdit, requests, save, stored, storedEntry, titles, TODAY, twoPages, typed
} from './diary-helpers.js';

const original = () => [entry('A', { content: 'old', category: 'life', duration_min: 10, tags: ['t'] })];
const fields = row => [row.title, row.content, row.category, row.duration_min];

export const tests = {
  async '两处改不同的项目：两边的修改都保留'() {
    await twoPages(original(), async (app, other) => {
      await openEdit(app, 'A');
      await edit(other, 'A', { content: 'from the other page', duration_min: '20' });
      fillIn(app, { title: 'B' });
      await save(app);
      equal(fields(stored(app)[0]), ['B', 'from the other page', 'life', 20], 'cloud');
      equal(app.questions, [], 'no question');
    });
  },
  async '两处改同一项：先询问，取消时不覆盖，输入保留'() {
    await twoPages(original(), async (app, other) => {
      await openEdit(app, 'A');
      await edit(other, 'A', { content: 'theirs', category: 'tech' });
      fillIn(app, { content: 'mine' });
      app.answer = false;
      await save(app);
      contains(app.questions.join(), '别处', 'asked');
      equal([fields(stored(app)[0]), isOpen(app), typed(app, 'content')], [['A', 'theirs', 'tech', 10], true, 'mine'], 'kept');
      app.answer = true;
      await save(app);
      equal(fields(stored(app)[0]), ['A', 'mine', 'tech', 10], 'mine wins only where both changed');
      check(!isOpen(app), 'closed');
    });
  },
  async '别处改了日期：询问后才覆盖'() {
    await twoPages(original(), async (app, other) => {
      await openEdit(app, 'A');
      await edit(other, 'A', { date: addDays(TODAY, -40) });
      fillIn(app, { title: 'B' });
      app.answer = false;
      await save(app);
      contains(app.questions.join(), '日期', 'asked');
      equal([stored(app)[0].title, stored(app)[0].date], ['A', addDays(TODAY, -40)], 'kept');
      app.answer = true;
      await save(app);
      equal([stored(app)[0].title, stored(app)[0].date], ['B', TODAY], 'overwritten after the question');
    });
  },
  async '保存前读不到云端时不写，输入保留'() {
    await twoPages(original(), async app => {
      await openEdit(app, 'A');
      fillIn(app, { title: 'B' });
      answerWith(app.cloud, 'planner_diary_list_day', offline);
      await save(app);
      equal([requests(app, 'update').length, stored(app)[0].title, isOpen(app), typed(app, 'title')], [0, 'A', true, 'B'], 'not written');
    });
  },
  async '编辑时别处没有改过：直接保存，不询问'() {
    await twoPages(original(), async app => {
      await edit(app, 'A', { title: 'B' });
      equal([fields(storedEntry(app, 'B')), app.questions, titles(app)], [['B', 'old', 'life', 10], [], ['B']], 'saved');
    });
  }
};
