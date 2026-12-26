// Search, filters, sorting, clicks, languages and coming back to the page. Run as a part of ai-management.page.js.
import { openAgain, wait } from '../shared/app.js';
import { check, contains, equal, noErrors } from '../shared/check.js';
import {
  add, cells, choose, DIALOG, edit, filledIn, fillIn, FORM, importFile, library, message, names, OPEN, openTools, press, ROOT, row, saved, savedTool,
  stars, tool, visit
} from './ai-helpers.js';

const HAN = /[\u3400-\u9fff]/;
// Every text and label that the page shows, also the hidden and the spoken ones.
function shownTexts(app) {
  const texts = [];
  const walker = app.doc.createTreeWalker(app.$(ROOT), app.page.NodeFilter.SHOW_TEXT);
  while (walker.nextNode()) texts.push(walker.currentNode.nodeValue.trim());
  app.$$(ROOT + ' *').forEach(element => ['placeholder', 'aria-label', 'title'].forEach(name => texts.push(element.getAttribute(name) || '')));
  app.$$(ROOT + ' input[name="category"], ' + ROOT + ' datalist option').forEach(element => texts.push(element.value));
  return texts.filter(Boolean);
}

export const tests = {
  async '搜索名称、全称、功能、分类和备注，不分大小写；输入时搜索框保持不变'() {
    const app = await openTools([
      tool('Alpha'), tool('B', { fullName: 'x ALPHA' }), tool('C', { primaryFunction: 'alpha' }), tool('D', { category: 'alpha' }), tool('E', { note: 'see alpha' }), tool('F')
    ]);
    const search = app.$('#aiwm-search');
    search.focus();
    await app.type('#aiwm-search', ' aLPha ');
    equal(names(app), ['Alpha', 'B', 'C', 'D', 'E'], 'found');
    // Replacing the field would break off typing Chinese or Japanese with an input method.
    check(app.$('#aiwm-search') === search && app.doc.activeElement === search, 'the field is still the same');
    await app.type('#aiwm-search', 'nothing');
    equal([names(app), app.text('.aiwm-empty')], [[], '暂无可显示的工具。'], 'nothing found');
    await app.type('#aiwm-search', '');
    equal(names(app).length, 6, 'all');
    noErrors(app);
  },
  async '按分类和评分筛选，可以同时使用'() {
    const app = await openTools([tool('A', { category: 'X', rating: 5 }), tool('B', { category: 'X' }), tool('C', { rating: 5 }), tool('D', { rating: 1 })]);
    await choose(app, 'category', 'X');
    equal(names(app), ['A', 'B'], 'category');
    await choose(app, 'rating', '5');
    equal(names(app), ['A'], 'both');
    await choose(app, 'category', '');
    equal(names(app), ['A', 'C'], 'rating');
    await choose(app, 'rating', 'unrated');
    equal(names(app), ['B'], 'unrated');
    equal([app.$('#aiwm-category').value, app.$('#aiwm-rating').value], ['', 'unrated'], 'the choice is shown');
    noErrors(app);
  },
  async '四种排序；按评分时未评分的始终在最后'() {
    const app = await openTools([
      tool('C', { rating: 3, clickCount: 1, lastClickedAt: '2026-12-03T00:00:00.000Z' }), tool('NONE'), tool('A', { rating: 5, clickCount: 9 }),
      tool('B', { rating: 1, clickCount: 5, lastClickedAt: '2026-12-05T00:00:00.000Z' })
    ]);
    equal(names(app), ['A', 'C', 'B', 'NONE'], 'at first: best rating first');
    await press(app, 'sort-rating');
    equal(names(app), ['B', 'C', 'A', 'NONE'], 'worst rating first');
    await choose(app, 'sort', 'name');
    equal(names(app), ['A', 'B', 'C', 'NONE'], 'name');
    await choose(app, 'sort', 'clicks');
    equal(names(app), ['A', 'B', 'C', 'NONE'], 'clicks');
    await choose(app, 'sort', 'recent');
    equal(names(app).slice(0, 2), ['B', 'C'], 'last used');
    await choose(app, 'sort', 'rating');
    equal(names(app), ['A', 'C', 'B', 'NONE'], 'best rating first again');
    noErrors(app);
  },
  async '通过链接打开官网：点击次数加 1，并记录时间；用鼠标中键打开也一样'() {
    const app = await openTools([tool('A', { clickCount: 2 }), tool('B')]);
    const link = row(app, 'A').querySelector('a');
    equal([link.getAttribute('href'), link.target, link.rel], ['https://a.example/', '_blank', 'noopener noreferrer'], 'link');
    contains(app.text('.aiwm-footer'), '最后点击：没有记录', 'never used');
    await visit(app, 'A');
    equal([savedTool('A').clickCount, cells(app, 'A')[5], savedTool('B').clickCount], [3, '3', 0], 'clicks');
    check(Date.now() - Date.parse(savedTool('A').lastClickedAt) < 5000, 'time', savedTool('A').lastClickedAt);
    check(!app.text('.aiwm-footer').includes('没有记录'), 'the last use is shown', app.text('.aiwm-footer'));
    const middle = button => row(app, 'A').querySelector('a').dispatchEvent(new app.page.MouseEvent('auxclick', { bubbles: true, cancelable: true, button }));
    middle(1);
    middle(2); // the right button only opens a menu
    await wait(50);
    equal([savedTool('A').clickCount, cells(app, 'A')[5]], [4, '4'], 'middle button');
    noErrors(app);
  },
  async '网址不是网页地址时，不显示为链接'() {
    const app = await openTools([tool('A', { url: 'javascript:alert(1)' })]);
    equal([names(app), row(app, 'A').querySelector('a')], [['A'], null], 'no link');
  },
  async '用户填写的内容在三种语言下都原样显示'() {
    // All of these are also texts of the interface.
    const words = { shortName: '工作', fullName: '计划', primaryFunction: '编辑', category: '学习', note: '保存' };
    const app = await openTools(library([tool('X', words), tool('Work', { fullName: 'Plans', primaryFunction: 'Edit', category: 'Company', note: 'Save' })], { categories: ['其他', '学习', 'Company'] }));
    for (const language of ['zh', 'en', 'ja', 'zh']) {
      await app.language(language);
      const texts = name => { const [first, second, , , note] = cells(app, name); return [first, second, note]; };
      equal([texts('工作'), texts('Work')], [['工作计划', '编辑学习', '保存'], ['WorkPlans', 'EditCompany', 'Save']], language);
      const categories = [...app.$('#aiwm-category').options].map(option => option.textContent);
      check(['学习', 'Company'].every(name => categories.includes(name)), 'categories in ' + language, categories);
      await press(app, 'edit-tool', '工作');
      equal([filledIn(app).category, app.$$('#aiwm-cats option').some(option => option.value === '学习')], ['学习', true], 'form in ' + language);
      await press(app, 'close');
      await press(app, 'edit-tool', '工作');
      await app.submit(FORM);
      equal(Object.fromEntries(Object.keys(words).map(key => [key, savedTool('工作')[key]])), words, 'saved in ' + language);
    }
    noErrors(app);
  },
  async '英文和日文界面没有残留中文，切换回来恢复中文'() {
    const app = await openTools();
    await press(app, 'visibility', 'Claude');
    await press(app, 'toggle-hidden');
    await press(app, 'edit-tool', 'Claude');
    await press(app, 'close');
    const chinese = shownTexts(app);
    for (const [language, sample] of [['en', 'AI tools library'], ['ja', 'AIツール一覧']]) {
      await app.language(language);
      await press(app, 'add-tool');
      await app.submit(FORM); // the browser refuses the empty form
      fillIn(app, { shortName: 'X', url: 'ftp://x/' });
      await app.submit(FORM);
      const texts = shownTexts(app);
      check(texts.includes(sample), 'language ' + language, texts);
      const same = language === 'en' ? texts.filter(text => HAN.test(text)) : texts.filter(text => HAN.test(text) && chinese.includes(text) && !['操作', '保存'].includes(text));
      equal(same, [], 'texts left in Chinese');
      check(message(app) && !message(app).includes('网址'), 'message', message(app));
      await press(app, 'close');
      await press(app, 'delete-tool', 'Claude');
      await importFile(app, library([tool('NEW')]));
      equal(app.questions.filter(text => language === 'en' ? HAN.test(text) : /[这确导]/.test(text)), [], 'questions');
      app.questions.length = 0;
      await add(app, { shortName: 'Claude', url: 'https://claude.ai/' });
    }
    await app.language('zh');
    check(app.text(ROOT).includes('AI 工具资料库'), 'Chinese again');
    noErrors(app);
  },
  async '英文界面中，默认分类显示英文，保存的仍是原来的名称'() {
    const app = await openTools(library([tool('A', { category: '代码开发' }), tool('MINE', { category: 'Other' })], { categories: ['代码开发', '其他', 'Other'] }));
    await app.language('en');
    check(!HAN.test(cells(app, 'A')[1]), 'shown in English', cells(app, 'A')[1]);
    await edit(app, 'A', { note: 'N' });
    equal(savedTool('A').category, '代码开发', 'an unchanged category');
    await edit(app, 'MINE', { note: 'N' });
    equal(savedTool('MINE').category, 'Other', 'a category of the user with the same name');
    await add(app, { shortName: 'NEW', url: 'https://new.example/' });
    equal(savedTool('NEW').category, '其他', 'the default category');
    await press(app, 'edit-tool', 'MINE');
    const name = app.$$('#aiwm-cats option').map(option => option.value)[0];
    fillIn(app, { category: name });
    await app.submit(FORM);
    equal(savedTool('MINE').category, '代码开发', 'chosen from the list');
    noErrors(app);
  },
  async '编辑窗口打开时切换语言：输入还在，关闭后显示新的语言'() {
    const app = await openTools([tool('A')]);
    await press(app, 'edit-tool', 'A');
    fillIn(app, { note: 'TYPED' });
    await app.language('en');
    equal([app.$(DIALOG).open, filledIn(app).note], [true, 'TYPED'], 'input');
    await app.submit(FORM);
    equal([savedTool('A').note, savedTool('A').category], ['TYPED', '其他'], 'saved');
    contains(app.text(ROOT), 'AI tools library', 'English');
    noErrors(app);
  },
  async '离开工作区再回来：显示最新的内容，筛选条件不变'() {
    const app = await openTools([tool('A', { rating: 1 }), tool('B')]);
    await choose(app, 'rating', '1');
    for (const workspace of ['plan', 'language', 'company']) {
      await app.click('#workspace-' + workspace);
      equal(app.visible(ROOT), false, workspace);
      await app.click(OPEN);
      equal([app.visible(ROOT), names(app), app.$('#aiwm-rating').value], [true, ['A'], '1'], 'back from ' + workspace);
    }
    noErrors(app);
  },
  async '登出：编辑窗口关闭，不挡住登录页面；数据不变，再次进入显示正确'() {
    const app = await openTools([tool('A', { rating: 3 })]);
    const before = saved();
    await press(app, 'edit-tool', 'A');
    await app.signOut();
    equal([app.$(DIALOG).open, saved()], [false, before], 'closed');
    await app.click('#workspace-plan');
    await app.click(OPEN);
    equal([names(app), stars(app, 'A'), app.$(DIALOG).open], [['A'], 3, false], 'opened again');
    noErrors(app);
  },
  async '一个工具的编辑窗口打开时，另一个页面的更新在关闭后显示'() {
    const app = await openTools([tool('A'), tool('B')]);
    const other = await openAgain();
    try {
      await other.click(OPEN);
      await press(app, 'edit-tool', 'A');
      fillIn(app, { note: 'TYPED' });
      await add(other, { shortName: 'C', url: 'https://c.example/' });
      await wait(50);
      equal([app.$(DIALOG).open, filledIn(app).note, names(app)], [true, 'TYPED', ['A', 'B']], 'open');
      await press(app, 'close');
      equal(names(app), ['A', 'B', 'C'], 'closed');
    } finally { other.close(); }
    noErrors(app);
  }
};
