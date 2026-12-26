// Quick add, and the window to add, edit or move a plan.
import { validDueAt } from './planner-domain-normalize.js';
import { completionKey, periodKey, RANDOM_BASE, updateCompletion, validPriority } from './planner-domain-periods.js';

const $ = id => document.getElementById(id);
const newId = () => crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(16).slice(2)}`; // no randomUUID without https

function newPlan(fields) {
  const now = new Date().toISOString();
  return { id: newId(), note: '', referenceUrl: '', period: 'daily', status: '待处理', priority: 1, dueAt: '', notifiedFor: '', createdAt: now, updatedAt: now, ...fields };
}

export function createPlannerEditor(planner, list) {
  const { text } = planner;
  const dialog = $('plan-dialog');
  let editingId = null, priority = 1;

  function setPriority(value) {
    priority = validPriority(Number(value));
    document.querySelectorAll('.priority-choice').forEach(button => button.setAttribute('aria-pressed', String(Number(button.dataset.priority) === priority)));
  }

  function open(plan = null) {
    editingId = plan?.id ?? null;
    const values = plan || { title: '', note: '', referenceUrl: '', dueAt: '', period: list.period, category: planner.state.categories[0], status: '待处理', priority: 1 };
    $('dialog-title').textContent = text(plan ? '编辑计划' : '新建计划');
    $('plan-title').value = values.title;
    $('plan-note').value = values.note;
    $('plan-reference-url').value = values.referenceUrl;
    $('plan-due-at').value = values.dueAt;
    $('plan-period').value = values.period;
    $('plan-category').value = values.category;
    $('plan-status').value = values.status;
    setPriority(values.priority);
    $('plan-move-field').hidden = planner.module !== 'plan' || !plan;
    $('plan-move-target').value = 'work';
    $('title-error').textContent = '';
    dialog.showModal();
    requestAnimationFrame(() => $('plan-title').focus());
  }

  function showError(message) {
    $('title-error').textContent = message;
    $('plan-title').focus();
  }

  // The values of the form, or null when the name is missing.
  function readForm() {
    const title = $('plan-title').value.trim();
    if (!title) {
      showError(text('请填写计划名称。'));
      return null;
    }
    return {
      title, priority,
      note: $('plan-note').value.trim(),
      referenceUrl: $('plan-reference-url').value.trim(),
      period: planner.module === 'plan' ? $('plan-period').value : 'daily',
      category: $('plan-category').value,
      status: planner.module === 'work' ? $('plan-status').value : '待处理',
      dueAt: validDueAt($('plan-due-at').value)
    };
  }

  function save() {
    const values = readForm();
    if (!values) return;
    const { period, dueAt } = values;
    const saved = planner.commit(next => {
      let plan = next.plans.find(item => item.id === editingId);
      if (editingId && !plan) throw new Error('要编辑的计划已不存在');
      if (!plan) next.plans.push(plan = newPlan());
      if (plan.dueAt !== dueAt) plan.notifiedFor = '';
      const cycleId = plan.period === period && plan.cycleId ? plan.cycleId : periodKey(period);
      Object.assign(plan, values, { cycleId: RANDOM_BASE[period] ? cycleId : undefined, updatedAt: new Date().toISOString() });
      if (planner.module === 'work') next.completions = updateCompletion(next.completions, completionKey('work', plan), plan.status === '已完成');
    }, editingId ? { undoLabel: '编辑计划', message: '计划已更新' } : { undoLabel: '新建计划', message: '计划已添加' });
    if (!saved) return;
    dialog.close();
    list.showPeriod(period);
    if (dueAt) allowReminders();
  }

  async function allowReminders() {
    if (!('Notification' in window)) planner.notify('计划已保存，但此浏览器不支持通知');
    else if (await Notification.requestPermission() === 'denied') planner.notify('计划已保存，但浏览器通知权限未开启');
  }

  function move() {
    const values = readForm();
    if (!values || !planner.ask('确定移动该计划到所选模块吗？原计划会从计划模块删除，目标模块中会创建一条未完成事项。')) return;
    // The message of the page is hidden behind this window, so it is repeated here.
    const problem = planner.movePlan(editingId, $('plan-move-target').value, newPlan({ title: values.title, note: values.note, referenceUrl: values.referenceUrl, priority }));
    if (problem) showError(problem);
    else dialog.close();
  }

  function quickAdd() {
    const input = $('quick-add-title'), error = $('quick-add-error'), title = input.value.trim();
    error.textContent = title ? '' : text('请先输入计划名称。');
    error.classList.toggle('show', !title);
    if (title && planner.commit(next => next.plans.push(newPlan({ title, category: next.categories[0] })), { undoLabel: '快速添加计划', message: '计划已添加' })) {
      input.value = '';
      list.clearFilters();
      list.showPeriod('daily');
    }
    input.focus();
  }

  function start() {
    $('quick-add-form').addEventListener('submit', event => { event.preventDefault(); quickAdd(); });
    $('quick-add-title').addEventListener('input', () => $('quick-add-error').classList.remove('show'));
    $('plan-form').addEventListener('submit', event => { event.preventDefault(); save(); });
    $('plan-move-button').addEventListener('click', move);
    for (const id of ['new-plan', 'empty-add', 'footer-add']) $(id).addEventListener('click', () => open());
    for (const id of ['close-dialog', 'cancel-dialog']) $(id).addEventListener('click', () => dialog.close());
    dialog.addEventListener('click', event => { if (event.target === dialog) dialog.close(); });
    document.querySelectorAll('.priority-choice').forEach(button => button.addEventListener('click', () => setPriority(button.dataset.priority)));
  }

  return { start, open };
}
