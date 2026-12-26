// The TOEIC question bank. Run as a part of language-learning.page.js. All questions are invented.
import { check, contains, equal, noErrors } from '../shared/check.js';
import { item, openLanguage, press, ROOT, saved, savedItem, showTab, stopSaving, toast, workspace } from './language-helpers.js';

function question(part, number, fields) {
  const start = part === 3 ? 32 + Math.floor((number - 32) / 3) * 3 : 0;
  const text = 'Number ' + number + '. Question ' + number + '?';
  return item('Q' + number, {
    type: 'listening', options: ['A', 'B', 'C', 'D'].map(letter => letter + ') option ' + letter + number),
    prompt: start ? '【原文】\nScript ' + start + '\n\n【题目】\n' + text : text,
    exam: { set: 6, test: 1, part, number, ...(start ? { groupStart: start, groupEnd: start + 2 } : {}) }, ...fields
  });
}
const numbers = (from, to) => Array.from({ length: to - from + 1 }, (_, index) => from + index);
const bank = () => workspace([
  ...numbers(1, 6).map(number => question(1, number)), ...numbers(7, 13).map(number => question(2, number)),
  question(3, 32, { answer: 'B', notes: 'WHY' }), question(3, 33, { answer: 'C) option' }), question(3, 34, { answer: 'A man is here' }),
  ...numbers(35, 37).map(number => question(3, number)), item('OTHER')
], { settings: { activeTab: 'toeic' } });

const shown = app => app.$$('.lw-exq-no').map(number => number.textContent);
const block = (app, title) => app.$('[data-qid="id-' + title + '"]');
const pick = (app, title, letter) => app.click(block(app, title).querySelector('[data-letter="' + letter + '"]'));
const feedback = (app, title) => block(app, title).querySelector('.lw-fb')?.textContent;
async function openPart(app, part) {
  await app.click('.lw-set-test');
  await app.click('[data-act="toeic-part"][data-part="' + part + '"]');
}

export const tests = {
  async '按“套 → T → Part”浏览：Part 1 每页 6 题，Part 2 每页 5 题，Part 3 每组一页'() {
    const app = await openLanguage(bank());
    contains(app.text('.lw-set'), '第 6 套T1已答 0/19', 'sets');
    await app.click('.lw-set-test');
    equal(app.$$('.lw-part strong + small').map(text => text.textContent), ['6 题 · 1 页', '7 题 · 2 页', '6 题 · 2 组', '暂无题目'], 'parts');
    await app.click('[data-act="toeic-part"][data-part="1"]');
    equal(shown(app), ['Q1', 'Q2', 'Q3', 'Q4', 'Q5', 'Q6'], 'part 1');
    await press(app, '.lw-exam-foot', '返回 Part 列表');
    await app.click('[data-act="toeic-part"][data-part="2"]');
    equal(shown(app), ['Q7', 'Q8', 'Q9', 'Q10', 'Q11'], 'part 2');
    await press(app, '.lw-exam-foot', '下一页');
    equal(shown(app), ['Q12', 'Q13'], 'part 2, next page');
    await press(app, '.lw-crumbs', '第 6 套 T1');
    await app.click('[data-act="toeic-part"][data-part="3"]');
    equal([shown(app), app.$$('.lw-chip').map(chip => chip.textContent)], [['Q32', 'Q33', 'Q34'], ['32–34', '35–37']], 'part 3');
    await press(app, '.lw-chips', '35–37');
    equal([shown(app), app.button('.lw-exam-foot', '下一组')], [['Q35', 'Q36', 'Q37'], undefined], 'part 3, last group');
    equal(saved().records, [], 'browsing is not studying');
    noErrors(app);
  },
  async '选题后判断对错并保存；答错不会变为“需要复习”'() {
    const app = await openLanguage(bank());
    await openPart(app, 3);
    await pick(app, 'Q32', 'B');
    await pick(app, 'Q33', 'A');
    await pick(app, 'Q34', 'A');
    contains(feedback(app, 'Q32'), '回答正确', 'right');
    contains(feedback(app, 'Q33'), '回答错误，正确答案是 C', 'wrong');
    contains(feedback(app, 'Q34'), '已记录你的选择 A', 'the answer is a sentence, not a letter');
    contains(block(app, 'Q32').querySelector('.lw-answer').textContent, 'WHY', 'explanation');
    equal(saved().settings.toeic.picks, { 'id-Q32': 'B', 'id-Q33': 'A', 'id-Q34': 'A' }, 'saved');
    equal([savedItem('Q33').status, saved().records.length], ['learning', 3], 'state');
    await pick(app, 'Q33', 'C');
    contains(feedback(app, 'Q33'), '回答正确', 'changed');
    equal(saved().records.length, 3, 'no further record');
    const again = await openLanguage(saved());
    contains(again.text('.lw-set'), '已答 3/19 · 答对 2/2', 'after opening again');
    noErrors(again);
  },
  async '原文默认折叠；没有作答时可以查看答案'() {
    const app = await openLanguage(bank());
    await openPart(app, 3);
    check(!app.text(ROOT).includes('Script 32'), 'the script is hidden');
    await press(app, '.lw-script', '显示原文');
    contains(app.text('.lw-script'), 'Script 32', 'shown');
    await press(app, '.lw-script', '收起原文');
    check(!app.text(ROOT).includes('Script 32'), 'hidden again');
    await press(app, block(app, 'Q32'), '查看答案');
    contains(block(app, 'Q32').textContent, 'WHY', 'answer');
    equal([saved().records, saved().settings.toeic], [[], undefined], 'looking is not answering');
  },
  async '清除选择只影响当前一页，学习记录保留'() {
    const app = await openLanguage(bank());
    await openPart(app, 3);
    await pick(app, 'Q32', 'A');
    await press(app, '.lw-exam-foot', '下一组');
    await pick(app, 'Q35', 'D');
    await press(app, '.lw-exam-foot', '清除本组选择');
    equal(saved().settings.toeic.picks, { 'id-Q32': 'A' }, 'the other group is kept');
    equal([feedback(app, 'Q35'), app.button('.lw-exam-foot', '清除'), savedItem('Q35').status, saved().records.length], [undefined, undefined, 'learning', 2], 'shown');
  },
  async '选择保存失败时，不显示为已作答'() {
    const app = await openLanguage(bank());
    await openPart(app, 3);
    const allowSaving = stopSaving(app);
    await pick(app, 'Q32', 'B');
    contains(toast(app), '保存失败', 'message');
    allowSaving();
    await showTab(app, 'toeic');
    equal([feedback(app, 'Q32'), saved().settings.toeic, savedItem('Q32').status], [undefined, undefined, 'not_started'], 'unchanged');
  },
  async '从题库打开详情后返回原来的题组；题目删除后退回上一层'() {
    const app = await openLanguage(bank());
    await openPart(app, 1);
    await press(app, block(app, 'Q2'), '详情与笔记');
    equal([app.text('.lw-detail-title'), shown(app)], ['Q2', ['Q2']], 'details');
    await press(app, '.lw-detail', '返回');
    equal(shown(app).length, 6, 'back on the page');
    const others = saved();
    localStorage.setItem('personal-language-study-workspace:v1', JSON.stringify({ ...others, items: others.items.filter(entry => entry.exam?.part !== 1) }));
    await showTab(app, 'toeic');
    equal([shown(app), app.$$('.lw-part').length], [[], 4], 'the list of parts');
    const empty = await openLanguage(workspace([item('OTHER')], { settings: { activeTab: 'toeic' } }));
    contains(empty.text(ROOT), '还没有托业题', 'no questions');
  }
};
