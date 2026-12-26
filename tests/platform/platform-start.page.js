// Start, entry page and languages.
import { openApp } from '../shared/app.js';
import { check, equal, noErrors } from '../shared/check.js';

function pageTexts(app) {
  const texts = [], walker = app.doc.createTreeWalker(app.doc.body, NodeFilter.SHOW_TEXT);
  while (walker.nextNode()) {
    const text = walker.currentNode.nodeValue.trim();
    if (text && !walker.currentNode.parentElement.closest('script,style')) texts.push(text);
  }
  return texts;
}
const added = (before, after) => after.filter(text => !before.includes(text) && !/\d:\d\d/.test(text)); // times change by themselves
const isForeign = text => !/[\u4e00-\u9fff]/.test(text) && /[A-Za-z\u3040-\u30ff]{3}/.test(text);

export const tests = {
  async '启动后显示入口页，没有脚本错误'() {
    const app = await openApp({ signedIn: false });
    check(app.visible('#entry-screen'), 'entry page is shown');
    check(!app.visible('#app-shell'), 'workspace is hidden before sign-in');
    noErrors(app);
  },
  async '英文按钮不会变回中文'() {
    const app = await openApp();
    await app.language('en');
    equal(app.text('[data-weather-refresh]'), 'Refresh', 'weather button in English');
    await app.language('ja');
    equal(app.text('[data-weather-refresh]'), '今すぐ更新', 'weather button in Japanese');
  },
  async '来回切换语言，文字保持正确'() {
    const app = await openApp();
    const chinese = pageTexts(app);
    await app.language('en');
    const english = pageTexts(app);
    await app.language('ja');
    await app.language('en');
    equal(added(english, pageTexts(app)), [], 'English is the same after Japanese');
    await app.language('zh');
    equal(added(chinese, pageTexts(app)).filter(isForeign), [], 'no foreign text after going back to Chinese');
    noErrors(app);
  }
};
