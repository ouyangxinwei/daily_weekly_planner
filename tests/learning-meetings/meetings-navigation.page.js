// Changing between the meetings and other parts of the app. Run as a part of learning-meetings.page.js.
import { check, equal, noErrors } from '../shared/check.js';
import { add, FORM, meeting, message, OPEN, openMeetings, press, titles } from './meetings-helpers.js';
import { dayInJapan as day } from '../shared/data.js';

const pressed = app => app.$$('.module-switch-row button[aria-pressed="true"]').map(button => button.id);
const shown = app => ({
  meetings: app.visible('#learning-meetings-workspace'), planner: app.visible('.planner-card'), diary: app.visible('#development-diary'),
  title: app.doc.title, buttons: pressed(app)
});
const MEETINGS = { meetings: true, planner: false, diary: false, title: '学习会议', buttons: ['open-learning-meetings'] };

export const tests = {
  async '打开时只显示学习会议；再点一次没有变化'() {
    const app = await openMeetings([meeting('A')]);
    equal(shown(app), MEETINGS, 'opened');
    await app.click(OPEN);
    equal([shown(app), titles(app)], [MEETINGS, ['A']], 'clicked again');
    noErrors(app);
  },
  async '切换到计划的各个分区：标题和按钮正确，再打开时回到列表'() {
    const app = await openMeetings();
    const plan = app.page.PlannerI18n;
    for (const module of ['plan', 'work', 'language', 'organize', 'results', 'future', 'memo', 'plan']) {
      await app.click('#module-' + module);
      const expected = app.doc.title;
      check(expected !== '学习会议' && plan, 'title of ' + module, expected);
      equal(shown(app), { meetings: false, planner: true, diary: false, title: expected, buttons: ['module-' + module] }, module);
      await app.click(OPEN);
      equal(shown(app), MEETINGS, 'meetings after ' + module);
      await app.click('#module-' + module); // back to the partition that was open before
      equal(shown(app), { meetings: false, planner: true, diary: false, title: expected, buttons: ['module-' + module] }, module + ' again');
      await app.click(OPEN);
      await press(app, '新增会议');
    }
    await app.click('#module-work');
    await app.click(OPEN);
    equal(app.$(FORM), null, 'the list is shown');
    noErrors(app);
  },
  async '与日记互相切换'() {
    const app = await openMeetings();
    await app.click('#module-work');
    const title = app.doc.title;
    await app.click(OPEN);
    await app.click('#module-diary');
    equal([app.visible('#learning-meetings-workspace'), app.visible('#development-diary'), app.doc.title], [false, true, title], 'diary');
    check(pressed(app).includes('module-diary') && !pressed(app).includes('open-learning-meetings'), 'diary button', pressed(app));
    await app.click(OPEN);
    equal(shown(app), MEETINGS, 'meetings after the diary');
    await app.click('#module-work');
    equal(shown(app), { meetings: false, planner: true, diary: false, title, buttons: ['module-work'] }, 'planner after both');
    noErrors(app);
  },
  async '切换到其他工作区再回来，显示计划'() {
    const app = await openMeetings();
    await app.click('#module-memo');
    const title = app.doc.title;
    for (const workspace of ['language', 'company', 'ai']) {
      await app.click(OPEN);
      await app.click('#workspace-' + workspace);
      equal([app.visible('#learning-meetings-workspace'), app.doc.title], [false, title], workspace);
      await app.click('#workspace-plan');
      equal(shown(app), { meetings: false, planner: true, diary: false, title, buttons: ['module-memo'] }, 'back from ' + workspace);
    }
    noErrors(app);
  },
  async '打开时切换语言，关闭后页面标题也是新的语言'() {
    const app = await openMeetings();
    await app.click('#module-work');
    await app.language('en');
    const english = app.doc.title;
    await app.language('zh');
    await app.click(OPEN);
    await app.language('ja');
    equal([app.doc.title, app.text('#learning-meetings-title')], ['学習イベント', '学習イベント'], 'Japanese');
    await app.language('en');
    equal(shown(app), { ...MEETINGS, title: 'Learning Meetings' }, 'English');
    await app.click('#workspace-plan');
    equal(app.doc.title, english, 'title of the planner');
    noErrors(app);
  },
  async '登出后关闭；再打开时显示列表，没有以前的提示'() {
    const app = await openMeetings();
    await app.click('#module-work');
    const title = app.doc.title;
    await app.click(OPEN);
    await add(app, { title: 'A', startDate: day(1) });
    await press(app, '新增会议');
    await app.signOut();
    equal([app.$('#learning-meetings-workspace').hidden, app.doc.title, pressed(app)], [true, title, ['module-work']], 'closed');
    await app.click(OPEN);
    equal([titles(app), message(app)], [['A'], ''], 'opened again');
    noErrors(app);
  },
  async 'Planner 仍可调用 closeWorkspace()；没有打开时调用不影响页面'() {
    const app = await openMeetings();
    app.page.PlannerLearningMeetings.closeWorkspace();
    const closed = shown(app);
    equal([closed.meetings, closed.planner, closed.buttons], [false, true, ['module-plan']], 'closed');
    await app.click('#module-diary');
    const diary = shown(app);
    app.page.PlannerLearningMeetings.closeWorkspace();
    equal([shown(app), diary.diary], [diary, true], 'the diary stays open');
    noErrors(app);
  }
};
