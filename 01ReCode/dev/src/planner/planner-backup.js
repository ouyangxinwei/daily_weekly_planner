// JSON backup files: one partition, or all seven.
import { APP_VERSION } from '../platform/release-info.js';
import { removePlanCompletions } from './planner-domain-periods.js';
import { getExpiredRandomPlans } from './planner-domain-query.js';
import { formatLocalDate } from './planner-formatters.js';
import { MODULE_TEXTS } from './planner-texts.js';

const MAX_FILE_BYTES = 2 * 1024 * 1024;
const MAX_PLANS = 5000;
const MAX_COMPLETIONS = 100000;
const $ = id => document.getElementById(id);
const pad = number => String(number).padStart(2, '0');
const fileTime = date => formatLocalDate(date).replaceAll('-', '') + '_' + [date.getHours(), date.getMinutes(), date.getSeconds()].map(pad).join('');

function download(name, content) {
  const link = document.createElement('a');
  link.href = URL.createObjectURL(new Blob([JSON.stringify(content, null, 2)], { type: 'application/json;charset=utf-8' }));
  link.download = name;
  document.body.append(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(link.href);
}

export function createPlannerBackup(planner) {
  function exportModule() {
    if (planner.isLocked()) {
      planner.showError('当前模块数据异常，无法导出不完整备份。请先从有效备份恢复。');
      return;
    }
    const { module, state } = planner;
    download(`${MODULE_TEXTS[module].title}_备份_${formatLocalDate()}.json`, { ...state, moduleType: module, appVersion: APP_VERSION, exportedAt: new Date().toISOString() });
    planner.notify('备份文件已导出');
  }

  function exportAll() {
    try {
      const now = new Date(), about = { appVersion: APP_VERSION, exportedAt: now.toISOString() };
      const modules = Object.fromEntries(Object.entries(planner.readAllForBackup()).map(([module, state]) => [module, { ...state, moduleType: module, ...about }]));
      download(`manman_planner_full_backup_${fileTime(now)}.json`, { app: 'manman-planner', backupType: 'full', backupVersion: 1, ...about, modules });
      planner.notify('七个模块的整体备份文件已导出');
    } catch (error) {
      window.AppLogger?.error('Data', 'exportFullBackup', 'Full JSON backup export failed', { error });
      planner.notify(error.message);
    }
  }

  // Gives the data of the file, or throws the reason why it is refused.
  function readBackup(content) {
    const source = content?.moduleType || 'plan'; // backups of the plan partition had no name at first
    if (source !== planner.module) throw new Error(planner.module === 'plan' ? '其他模块的备份不能导入计划模块。' : '请使用当前模块导出的 JSON 备份。');
    const imported = planner.normalize(content);
    if (!imported) throw new Error('文件格式不正确，或版本不受支持。');
    if (imported.plans.length > MAX_PLANS || imported.trash.length > MAX_PLANS) throw new Error('计划数量超过导入上限（5000 条）。');
    if (Object.keys(imported.completions).length > MAX_COMPLETIONS) throw new Error('完成记录数量超过导入上限。');
    const plans = [...imported.plans, ...imported.trash.map(item => item.plan)];
    if (plans.some(plan => !plan.id || plan.id.length > 100 || !plan.title.trim())) throw new Error('文件中包含无效计划，请使用本网页导出的 JSON 备份。');
    if (new Set(plans.map(plan => plan.id)).size < plans.length) throw new Error('文件中存在重复的计划 ID。');
    if (planner.module !== 'plan') imported.plans.forEach(plan => Object.assign(plan, { period: 'daily', cycleId: undefined }));
    return imported;
  }

  async function importFile(file) {
    if (file.size > MAX_FILE_BYTES) {
      planner.notify('文件过大，备份文件不能超过 2 MB');
      return;
    }
    try {
      const imported = readBackup(JSON.parse(await file.text()));
      const question = '将导入 {count} 个计划。\n\n导入只替换本机计划数据，不影响其他模块。建议先导出当前模块备份。\n\n确定继续吗？';
      if (!planner.ask(question, { count: imported.plans.length })) return;
      for (const { id } of getExpiredRandomPlans(imported.plans)) {
        imported.plans = imported.plans.filter(plan => plan.id !== id);
        imported.completions = removePlanCompletions(imported.completions, id);
      }
      planner.replaceState(imported, '备份已导入');
    } catch (error) {
      planner.notify(error instanceof SyntaxError ? '无法读取 JSON：文件内容不是有效格式。' : error.message);
    }
  }

  function start() {
    $('export-backup').addEventListener('click', exportModule);
    $('export-full-backup').addEventListener('click', exportAll);
    $('import-backup').addEventListener('click', () => $('backup-file').click());
    $('backup-file').addEventListener('change', event => {
      const [file] = event.target.files;
      if (file) importFile(file).finally(() => { event.target.value = ''; }); // the same file can be chosen again
    });
  }

  return { start };
}
