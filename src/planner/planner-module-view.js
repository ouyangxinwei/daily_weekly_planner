// Everything around the list that changes with the partition: titles, buttons, hints and form fields.
import { formatCalendarDate, getPlannerGreeting } from './planner-formatters.js';
import { MODULE_TEXTS } from './planner-texts.js';

const MODE_CLASSES = ['work', 'language', 'organize', 'results', 'future', 'memo'];
const $ = id => document.getElementById(id);

export function showGreeting(planner) {
  const now = new Date();
  $('today-date').textContent = formatCalendarDate(now, planner.locale());
  $('greeting').textContent = planner.t(getPlannerGreeting(planner.module, now.getHours()));
}

export function showModule(planner) {
  const { module, t, text } = planner;
  const isPlan = module === 'plan', { title, add, example, note } = MODULE_TEXTS[module];
  const meetingsOpen = document.body.classList.contains('learning-meetings-mode');

  document.title = t(title);
  MODE_CLASSES.forEach(name => document.body.classList.toggle(name + '-mode', name === module));
  Object.keys(MODULE_TEXTS).forEach(name => $('module-' + name).setAttribute('aria-pressed', String(!meetingsOpen && name === module)));
  $('open-learning-meetings').setAttribute('aria-pressed', String(meetingsOpen));

  $('period-tabs').hidden = !isPlan;
  $('period-field').hidden = !isPlan;
  $('work-status-field').hidden = module !== 'work';

  const labels = {
    'new-plan': t(add),
    'empty-add': text('添加一项计划'),
    'footer-add': text('＋ 添加计划'),
    'export-backup': text('导出计划 JSON'),
    'import-backup': text('导入计划 JSON'),
    'clear-period': isPlan ? t('清空当前标签计划') : text('清空计划内容'),
    'clear-completed': isPlan ? t('清空当前标签已完成') : text('清空已完成计划'),
    'clear-scope': isPlan ? t('仅清理当前标签中的计划') : text('仅清理当前计划模块中的内容'),
    'storage-note-text': t(note),
    'trash-title': text('计划回收站'),
    'trash-hint': text('删除的计划内容保留 30 天，之后自动永久清理。'),
    'archive-title': text('已归档计划'),
    'archive-hint': text('归档不会删除计划内容；可以随时取消归档。')
  };
  Object.entries(labels).forEach(([id, label]) => { $(id).textContent = label; });

  $('plan-dialog').querySelector('label[for="plan-title"]').textContent = text('计划名称');
  $('plan-form').querySelector('button[type="submit"]').textContent = text('保存计划');
  $('plan-title').placeholder = t(example);
  $('quick-add-title').placeholder = text('快速添加计划…');
  $('quick-add-title').setAttribute('aria-label', text('计划名称'));
  $('quick-add-form').setAttribute('aria-label', text('快速添加计划'));
}
