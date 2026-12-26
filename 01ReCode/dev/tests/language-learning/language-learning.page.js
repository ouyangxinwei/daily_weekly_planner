import { openApp } from '../shared/app.js';
import { contains, equal, noErrors } from '../shared/check.js';

const ROOT = '#language-workspace-root';

export const tests = {
  async '导入时说明有多少条笔记不会导入'() {
    const app = await openApp();
    await app.click('#workspace-language');
    await app.click('[data-act="tab"][data-tab="settings"]');
    app.answer = false; // only read the question, do not import
    const before = { ...localStorage };
    const backup = { schemaVersion: 2, moduleType: 'language-workspace', items: [], records: [], notes: [{ wrong: 1 }, { wrong: 2 }] };
    await app.chooseFile(app.$(ROOT + ' input[type="file"]'), 'backup.json', JSON.stringify(backup));
    contains(app.questions.join(), '2 条笔记缺少必要信息', 'question before the import');
    equal({ ...localStorage }, before, 'nothing changes when the import is refused');
    noErrors(app);
  }
};
