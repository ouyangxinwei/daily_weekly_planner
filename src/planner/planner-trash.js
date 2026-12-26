// Deleting, clearing and archiving plans, and the windows of the trash and the archive.
import { createElement } from '../platform/shared/dom.js';
import { getArchivedPlans, movePlansToTrash, removeTrashItems, restoreTrashEntries, TRASH_RETENTION_MS, updatePlanArchive } from './planner-domain-lifecycle.js';
import { PERIODS } from './planner-domain-periods.js';

const DAY = 24 * 60 * 60 * 1000;
const $ = id => document.getElementById(id);
const button = (text, className, onclick) => createElement('button', { type: 'button', className, text, onclick });

export function createPlannerTrash(planner, list) {
  const { t, text } = planner;
  const time = value => new Date(value).toLocaleString(planner.locale());
  const periodName = plan => planner.module === 'plan' ? t(PERIODS[plan.period].label) + ' · ' : '';

  // ---------- Actions ----------
  function moveToTrash(plans) {
    const count = plans.length;
    planner.commit(next => Object.assign(next, movePlansToTrash(next.plans, next.completions, next.trash, plans, new Date().toISOString())),
      count === 1 ? { undoLabel: '删除计划', message: '计划已移入回收站' } : { undoLabel: '批量删除计划', message: '已将 {count} 个计划移入回收站', values: { count } });
  }
  function remove(plan) {
    if (planner.ask('将“{title}”移入回收站？可在 30 天内恢复。', { title: plan.title })) moveToTrash([plan]);
  }
  // Clears the whole tab, also what the search or the filter hides.
  function clearTab(plans, question) {
    if (plans.length && planner.ask(question, { tab: list.tabName(), count: plans.length })) moveToTrash(plans);
  }
  function setArchived(plan, archived) {
    planner.commit(next => { next.plans = updatePlanArchive(next.plans, plan.id, archived ? new Date().toISOString() : ''); },
      archived ? { undoLabel: '归档计划', message: '计划已归档' } : { undoLabel: '取消归档', message: '已取消归档' });
  }
  function restore(indexes) {
    const { plans, trash } = planner.state;
    const possible = indexes.filter(index => !plans.some(plan => plan.id === trash[index].plan.id));
    if (!possible.length) {
      planner.notify('没有可恢复的计划：可能存在相同 ID');
      return;
    }
    planner.commit(next => Object.assign(next, restoreTrashEntries(next.plans, next.completions, next.trash, possible)),
      { undoLabel: '恢复回收站计划', message: '已恢复 {count} 个计划', values: { count: possible.length } });
  }
  function removeForever(indexes, question, values) {
    if (!indexes.length || !planner.ask(question, values)) return;
    planner.commit(next => { next.trash = removeTrashItems(next.trash, indexes); }, { message: '已永久删除 {count} 个计划', values: { count: indexes.length } });
  }

  // ---------- Windows ----------
  function row(before, title, details, actions) {
    return createElement('div', { className: 'manage-item' }, [
      before, createElement('div', { text: title }, [createElement('small', { text: details })]), createElement('div', { className: 'manage-actions' }, actions)
    ]);
  }
  function trashRow({ plan, deletedAt }, index) {
    const check = createElement('input', { type: 'checkbox', 'aria-label': text('选择{title}', { title: plan.title }) });
    const days = Math.max(0, Math.ceil((Date.parse(deletedAt) + TRASH_RETENTION_MS - Date.now()) / DAY));
    return row(check, plan.title, periodName(plan) + text('删除于 {time} · {days} 天后清理', { time: time(deletedAt), days }), [
      button(t('恢复'), 'secondary', () => restore([index])),
      button(t('永久删除'), 'clear-btn', () => removeForever([index], '永久删除“{title}”？此操作无法撤销。', { title: plan.title }))
    ]);
  }
  function archiveRow(plan) {
    return row(null, plan.title, periodName(plan) + text('归档于 {time}', { time: time(plan.archivedAt) }), [
      button(t('取消归档'), 'secondary', () => setArchived(plan, false)),
      button(t('删除'), 'text-btn delete', () => remove(plan))
    ]);
  }
  function fill(id, rows, emptyText) {
    $(id).replaceChildren(...(rows.length ? rows : [createElement('p', { className: 'field-hint', text: text(emptyText) })]));
  }
  function render() {
    const { trash, plans } = planner.state;
    $('trash-count').textContent = String(trash.length);
    for (const id of ['trash-restore-selected', 'trash-delete-selected', 'trash-empty']) $(id).disabled = !trash.length;
    $('trash-select-all').textContent = t('全选');
    fill('trash-list', trash.map(trashRow), '回收站是空的。');
    fill('archive-list', getArchivedPlans(plans).map(archiveRow), '暂无归档计划。');
  }

  const checks = () => [...$('trash-list').querySelectorAll('input')];
  const selected = () => checks().flatMap((check, index) => check.checked ? [index] : []);
  function selectAll() {
    const all = checks().some(check => !check.checked);
    checks().forEach(check => { check.checked = all; });
    $('trash-select-all').textContent = t(all ? '取消全选' : '全选');
  }
  function withSelected(action, hint) {
    const indexes = selected();
    if (indexes.length) action(indexes);
    else planner.notify(hint);
  }

  function start() {
    for (const name of ['trash', 'archive']) {
      const dialog = $(name + '-dialog');
      $('open-' + name).addEventListener('click', () => {
        planner.cleanTrash();
        render();
        dialog.showModal();
      });
      for (const end of ['-close', '-done']) $(name + end).addEventListener('click', () => dialog.close());
    }
    $('trash-select-all').addEventListener('click', selectAll);
    $('trash-restore-selected').addEventListener('click', () => withSelected(restore, '请先选择要恢复的计划'));
    $('trash-delete-selected').addEventListener('click', () => withSelected(
      indexes => removeForever(indexes, '永久删除选中的 {count} 个计划？此操作无法撤销。', { count: indexes.length }), '请先选择要永久删除的计划'));
    $('trash-empty').addEventListener('click', () => {
      const all = planner.state.trash.map((item, index) => index);
      removeForever(all, '永久删除回收站中的全部 {count} 个计划？此操作无法撤销。', { count: all.length });
    });
    $('clear-period').addEventListener('click', () => clearTab(list.tabPlans(), '确定将“{tab}”标签中的全部 {count} 个计划移入回收站吗？可在 30 天内恢复。'));
    $('clear-completed').addEventListener('click', () => clearTab(list.tabPlans().filter(planner.isDone), '确定将“{tab}”标签中已完成的 {count} 个计划移入回收站吗？可在 30 天内恢复。'));
  }

  return { start, render, remove, archive: plan => setArchived(plan, true) };
}
