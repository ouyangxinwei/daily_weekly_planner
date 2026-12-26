// Category choices of the open partition, and the windows to manage them.
import { createElement } from '../platform/shared/dom.js';
import { getDefaultCategories } from './planner-domain-normalize.js';
import { countCategoryUsage } from './planner-domain-query.js';

const FIXED_CATEGORY = '未分类'; // where it is a default category, it cannot be changed
const MAX_LENGTH = 30;
const $ = id => document.getElementById(id);

// Gives every plan of a category, also those in the trash, another category.
function replaceCategory(state, from, to) {
  const now = new Date().toISOString();
  for (const plan of [...state.plans, ...state.trash.map(item => item.plan)]) {
    if (plan.category === from) Object.assign(plan, { category: to, updatedAt: now });
  }
}

export function createPlannerCategories(planner) {
  const { t, text } = planner;
  let editing = null, deleting = null;

  const isDefault = category => getDefaultCategories(planner.module).includes(category);
  const isFixed = category => category === FIXED_CATEGORY && isDefault(category);
  const usage = category => countCategoryUsage(planner.state.plans, planner.state.trash, category);
  // Names written by the user are marked, so that they are not translated.
  const option = category => createElement('option', { value: category, text: category, 'data-user-category': isDefault(category) ? null : 'true' });
  const nameClass = category => isDefault(category) ? '' : ' user-category-name';

  function renderChoices() {
    const { categories } = planner.state, planCategory = $('plan-category'), filter = $('category-filter');
    const chosen = planCategory.value, filtered = filter.value;
    planCategory.replaceChildren(...categories.map(option));
    filter.replaceChildren(createElement('option', { value: 'all', text: t('所有分类') }), ...categories.map(option));
    planCategory.value = categories.includes(chosen) ? chosen : categories[0];
    filter.value = categories.includes(filtered) ? filtered : 'all';
  }
  function categoryRow(category) {
    const button = (label, disabled, onclick) => createElement('button', { type: 'button', className: 'secondary', text: t(label), disabled, onclick });
    return createElement('div', { className: 'category-manage-row' }, [
      createElement('div', {}, [
        createElement('div', { className: 'category-manage-name' + nameClass(category), text: category }),
        createElement('small', { className: 'category-manage-meta', text: text('关联计划：') + usage(category) + t('（含回收站）') })
      ]),
      createElement('div', { className: 'category-manage-actions' }, [
        button('编辑', isFixed(category), () => edit(category)),
        button('删除', isFixed(category) || planner.state.categories.length <= 1, () => remove(category))
      ])
    ]);
  }
  function render() {
    renderChoices();
    $('category-list').replaceChildren(...planner.state.categories.map(categoryRow));
  }

  // ---------- Add and rename ----------
  function edit(category) {
    editing = category;
    $('category-name').value = category || '';
    $('category-error').textContent = '';
    $('category-submit').textContent = t(category ? '保存分类' : '添加分类');
    $('category-cancel-edit').hidden = !category;
    if (category) $('category-name').focus();
  }
  function problemWith(name) {
    if (!name) return '分类名称不能为空。';
    if (name.length > MAX_LENGTH) return '分类名称不能超过 30 个字符。';
    const same = item => item !== editing && item.toLocaleLowerCase() === name.toLocaleLowerCase();
    return planner.state.categories.some(same) ? '分类名称已存在。' : '';
  }
  function save() {
    const name = $('category-name').value.trim(), old = editing, problem = problemWith(name);
    $('category-error').textContent = problem && t(problem);
    if (problem) return;
    const saved = planner.commit(next => {
      if (!old) next.categories.push(name);
      else {
        next.categories = next.categories.map(category => category === old ? name : category);
        replaceCategory(next, old, name);
      }
    }, old ? { undoLabel: '编辑分类', message: '分类已更新' } : { undoLabel: '添加分类', message: '分类已添加' });
    if (saved) edit(null);
  }

  // ---------- Delete ----------
  function remove(category) {
    const count = usage(category);
    if (!count) {
      if (!planner.ask('确定删除此分类？')) return;
      planner.commit(next => { next.categories = next.categories.filter(item => item !== category); }, { undoLabel: '删除分类', message: '分类已删除。' });
      edit(null);
      return;
    }
    deleting = category;
    $('category-delete-name').textContent = category;
    $('category-delete-name').className = nameClass(category).trim();
    $('category-delete-count').textContent = String(count);
    $('category-delete-target').replaceChildren(...planner.state.categories.filter(item => item !== category).map(option));
    $('category-delete-dialog').showModal();
  }
  function transferAndRemove() {
    const target = $('category-delete-target').value;
    const saved = planner.commit(next => {
      if (![deleting, target].every(category => next.categories.includes(category))) throw new Error('分类已发生变化，请重新操作。');
      replaceCategory(next, deleting, target);
      next.categories = next.categories.filter(category => category !== deleting);
    }, { undoLabel: '删除分类并转移计划', message: '分类已删除，关联计划已转移。' });
    if (saved) $('category-delete-dialog').close();
  }

  function start() {
    const dialog = $('category-dialog'), deleteDialog = $('category-delete-dialog');
    $('manage-categories').addEventListener('click', () => {
      edit(null);
      render();
      dialog.showModal();
    });
    $('category-close').addEventListener('click', () => dialog.close());
    $('category-cancel-edit').addEventListener('click', () => edit(null));
    $('category-form').addEventListener('submit', event => { event.preventDefault(); save(); });
    $('category-delete-confirm').addEventListener('click', transferAndRemove);
    for (const id of ['category-delete-close', 'category-delete-cancel']) $(id).addEventListener('click', () => deleteDialog.close());
    deleteDialog.addEventListener('click', event => { if (event.target === deleteDialog) deleteDialog.close(); });
  }

  return { start, render };
}
