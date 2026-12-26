// Moving, damaged data, backup files and the cloud. Run as a part of planner.page.js.
import { wait } from '../shared/app.js';
import { check, contains, equal, noErrors } from '../shared/check.js';
import { createCloud, json } from '../shared/fake-cloud.js';
import { KEYS, MODULES, notice, openPlanner, partition, plan, quickAdd, stored, storedTitles, taskButton, titles } from './planner-helpers.js';

const CONFIG = { 'personal-planner:supabase-config:v1': JSON.stringify({ url: 'https://example.supabase.co', key: 'test-key' }) };
const CLOUD_NAMES = { organize: 'organizer' };
const importFile = (app, content) => app.chooseFile(app.$('#backup-file'), 'backup.json', typeof content === 'string' ? content : JSON.stringify(content));

// `snapshot` is what the cloud holds; changed by an upload.
async function openWithCloud(partitions, snapshot, options) {
  const cloud = createCloud();
  const server = { snapshot };
  cloud.on('planner_get_data', () => json(server.snapshot));
  cloud.on('planner_put_data', ({ body }) => { server.snapshot = body.p_data; return json(true); });
  const app = await openPlanner(partitions, { cloud, storage: CONFIG, ...options });
  await app.language('zh'); // shows the signed-in state
  return { app, server };
}
async function press(app, selector) {
  await app.click(selector);
  await wait(150);
}
function wholeSnapshot(title) {
  const result = { ...partition([plan(title + '-plan')]) };
  MODULES.filter(module => module !== 'plan').forEach(module => { result[CLOUD_NAMES[module] || module] = partition([plan(title + '-' + module)]); });
  return result;
}

export const tests = {
  async '移动计划：移到五个分区，内容保留，原计划删除'() {
    const targets = ['work', 'organize', 'language', 'results', 'future'];
    const app = await openPlanner({ plan: partition(targets.map(name => plan('TO ' + name, { note: 'NOTE', priority: 3 }))), work: { ...partition([plan('OLD')]), unknownField: 'keep' } });
    equal([...app.$('#plan-move-target').options].map(option => option.value).sort(), [...targets].sort(), 'targets');
    for (const target of targets) {
      await app.click(taskButton(app, 'TO ' + target, '编辑'));
      await app.type('#plan-move-target', target);
      await app.click('#plan-move-button');
      const moved = stored(target).plans.at(-1);
      equal([moved.title, moved.note, moved.priority, moved.period], ['TO ' + target, 'NOTE', 3, 'daily'], target);
    }
    equal([storedTitles('plan'), storedTitles('work'), stored('work').unknownField], [[], ['OLD', 'TO work'], 'keep'], 'nothing is lost');
    noErrors(app);
  },
  async '移动计划：目标数据损坏或保存失败时，两边都不变'() {
    const app = await openPlanner({ plan: partition([plan('A')]), work: '{broken' });
    await app.click(taskButton(app, 'A', '编辑'));
    await app.click('#plan-move-button');
    contains(app.text('#title-error'), '移动已取消', 'reason in the window');
    equal([storedTitles('plan'), localStorage.getItem(KEYS.work)], [['A'], '{broken'], 'unchanged');
    const original = app.page.Storage.prototype.setItem;
    app.page.Storage.prototype.setItem = function (key, value) {
      if (key === KEYS.plan) throw new Error('storage is full');
      original.call(this, key, value);
    };
    await app.type('#plan-move-target', 'future');
    await app.click('#plan-move-button');
    equal([storedTitles('plan'), localStorage.getItem(KEYS.future)], [['A'], null], 'the copy is removed again');
  },
  async '保存失败时保留原来的数据和显示'() {
    const app = await openPlanner({ plan: partition([plan('A')]) });
    app.page.Storage.prototype.setItem = () => { throw new Error('storage is full'); };
    await quickAdd(app, 'B');
    contains(app.text('#storage-error'), '保存失败', 'reason');
    equal([titles(app), storedTitles('plan')], [['A'], ['A']], 'unchanged');
  },
  async '数据损坏的分区：保持原文，禁止修改和导出，导入备份后恢复'() {
    const app = await openPlanner({ work: '{broken' }, { module: 'work' });
    const downloads = app.catchDownloads();
    await quickAdd(app, 'NEW');
    await app.click('#export-backup');
    contains(app.text('#storage-error'), '数据异常', 'reason');
    equal([localStorage.getItem(KEYS.work), downloads], ['{broken', []], 'the original is kept');
    await app.click('#export-full-backup');
    equal(downloads, [], 'no incomplete full backup');
    await importFile(app, { ...partition([plan('BACKUP')]), moduleType: 'work' });
    equal([titles(app), storedTitles('work'), app.visible('#storage-error')], [['BACKUP'], ['BACKUP'], false], 'recovered');
    await quickAdd(app, 'NEW');
    equal(storedTitles('work'), ['BACKUP', 'NEW'], 'usable again');
  },
  async '导入备份：先确认；其他分区、无效或重复的内容被拒绝'() {
    const app = await openPlanner({ plan: partition([plan('A')]) });
    const same = plan('B');
    for (const [content, reason] of [
      ['{broken', '不是有效格式'], [{ schemaVersion: 2 }, '格式不正确'],
      [{ ...partition([]), moduleType: 'work' }, '其他模块的备份'], [partition([same, same]), '重复的计划 ID']
    ]) {
      await importFile(app, content);
      contains(notice(app), reason, 'refused');
    }
    app.answer = false;
    await importFile(app, partition([plan('B')]));
    equal(storedTitles('plan'), ['A'], 'nothing has changed');
    app.answer = true;
    await importFile(app, partition([plan('B'), plan('EXPIRED', { period: 'weekly_random', cycleId: '2026-01-05' })]));
    equal(storedTitles('plan'), ['B'], 'imported without expired random plans');
    contains(notice(app), '备份已导入', 'message');
  },
  async '导出：单个分区和七个分区的整体备份'() {
    const app = await openPlanner({ plan: partition([plan('A')]), memo: partition([plan('M')]) });
    const files = [];
    app.page.URL.createObjectURL = blob => { files.push(blob); return 'blob:test'; };
    const downloads = app.catchDownloads();
    await app.click('#export-backup');
    await app.click('#export-full-backup');
    const [single, full] = await Promise.all(files.map(async file => JSON.parse(await file.text())));
    equal([single.moduleType, single.plans.map(item => item.title)], ['plan', ['A']], 'one partition');
    equal([full.backupType, Object.keys(full.modules), full.modules.memo.plans[0].title], ['full', MODULES, 'M'], 'all partitions');
    check(downloads[0].startsWith('慢慢计划_备份_') && downloads[1].startsWith('manman_planner_full_backup_'), 'file names', downloads);
  },

  async '同步一个分区：上传和下载不影响其他分区；取消时不变'() {
    const { app, server } = await openWithCloud({ work: partition([plan('LOCAL')]), memo: partition([plan('MINE')]) }, wholeSnapshot('CLOUD'), { module: 'work' });
    const cloudTitles = name => server.snapshot[name].plans.map(item => item.title);
    app.answer = false;
    await press(app, '#sync-upload');
    await press(app, '#sync-download');
    equal([cloudTitles('work'), storedTitles('work')], [['CLOUD-work'], ['LOCAL']], 'cancelled');
    app.answer = true;
    await press(app, '#sync-upload');
    equal([cloudTitles('work'), cloudTitles('memo'), server.snapshot.plans[0].title], [['LOCAL'], ['CLOUD-memo'], 'CLOUD-plan'], 'uploaded');
    server.snapshot.work = partition([plan('NEWER')]);
    await press(app, '#sync-download');
    equal([titles(app), storedTitles('work'), storedTitles('memo')], [['NEWER'], ['NEWER'], ['MINE']], 'downloaded');
    noErrors(app);
  },
  async '同步全部分区：上传、下载；云端缺少的分区保留本地数据'() {
    const { app, server } = await openWithCloud({ plan: partition([plan('LOCAL')]), memo: partition([plan('MINE')]) }, null);
    await press(app, '#sync-all-upload');
    equal([server.snapshot.plans[0].title, server.snapshot.memo.plans[0].title], ['LOCAL', 'MINE'], 'uploaded');
    server.snapshot = wholeSnapshot('CLOUD');
    delete server.snapshot.memo;
    await press(app, '#sync-all-download');
    equal([titles(app), storedTitles('organize'), storedTitles('memo')], [['CLOUD-plan'], ['CLOUD-organize'], ['MINE']], 'downloaded');
    noErrors(app);
  },
  async '同步：确认期间云端有变化时取消；数据损坏时不上传'() {
    const { app, server } = await openWithCloud({ plan: partition([plan('LOCAL')]), work: '{broken' }, wholeSnapshot('CLOUD'));
    app.page.confirm = () => { server.snapshot = wholeSnapshot('OTHER DEVICE'); return true; };
    await press(app, '#sync-upload');
    contains(app.text('#sync-status'), '发生变化', 'reason');
    equal(server.snapshot.plans[0].title, 'OTHER DEVICE-plan', 'not overwritten');
    await press(app, '#sync-all-upload');
    equal(app.cloud.find('planner_put_data').length, 0, 'no upload of incomplete data');
  }
};
