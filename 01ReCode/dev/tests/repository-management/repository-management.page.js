import { openApp } from '../shared/app.js';
import { check, equal, noErrors } from '../shared/check.js';
import { createCloud, offline } from '../shared/fake-cloud.js';

const OPEN = '#open-repository-management', EDITOR = '#repository-editor', ADD = '#repository-add';
const editorOpen = app => !app.$(EDITOR).classList.contains('rm-hidden');

export const tests = {
  async '关闭后再打开，编辑表单不会留在画面上'() {
    const app = await openApp();
    await app.click(OPEN);
    await app.click(ADD);
    check(editorOpen(app), 'the editor opens');
    await app.click('#repository-close');
    await app.click(OPEN);
    check(!editorOpen(app), 'the editor is closed');
    noErrors(app);
  },
  async '清单读取失败时不能新增，云端清单不变'() {
    const cloud = createCloud();
    cloud.on('repositor', offline);
    const app = await openApp({ cloud });
    await app.click(OPEN);
    app.$(ADD).click();
    check(!editorOpen(app), 'the editor stays closed');
    equal(cloud.requests.filter(request => request.method === 'PUT').length, 0, 'nothing is written');
  }
};
