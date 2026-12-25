import fs from 'node:fs';
import assert from 'node:assert/strict';
import { loadPlannerDomain } from './lib/planner-domain.mjs';

// Runtime code moved from index.html to src/planner/planner-core.js and planner-domain.js; check all three.
const html = fs.readFileSync('index.html', 'utf8') + '\n' + fs.readFileSync('src/planner/planner-core.js', 'utf8') + '\n' + fs.readFileSync('src/planner/planner-domain.js', 'utf8');
const i18n = fs.readFileSync('i18n.js', 'utf8');
const sw = fs.readFileSync('sw.js', 'utf8');
const changelog = fs.readFileSync('CHANGELOG.md', 'utf8');

const required = [
  ['four module buttons', 'id="module-plan" type="button" aria-pressed="true"'],
  ['work module button', 'id="module-work"'],
  ['language module button', 'id="module-language"'],
  ['organize module button', 'id="module-organize"'],
  ['results module button', 'id="module-results"'],
  ['future module button', 'id="module-future"'],
  ['results local key', "RESULTS_KEY='personal-results:v1'"],
  ['future local key', "FUTURE_KEY='personal-future:v1'"],
  ['six legacy modules plus Memo', "const SOURCE_MODULES=['plan','work','language','organize','results','future'];const ALL_MODULES=[...SOURCE_MODULES,'memo']"],
  ['results cloud partition', "results:'results'"],
  ['future cloud partition', "future:'future'"],
  ['work local key', "WORK_KEY='personal-work:v1'"],
  ['language local key', "LANGUAGE_KEY='personal-language:v1'"],
  ['plan migration runner', 'migrateLegacyPlanWorkCategory'],
  ['pure plan migration transformer', 'buildPlanCategoryMigration(source)'],
  ['migration persistence guard', 'save(migration.state)'],
  ['append fixed Uncategorized', "next.categories.push('未分类')"],
  ['trash migration', "item.plan?.category==='工作'"],
  ['fixed Uncategorized', "category==='未分类'"],
  ['work status field', 'id="work-status-field"'],
  ['typed JSON backup', 'moduleType:activeModule'],
  ['module backup guard', 'raw?.moduleType!==activeModule'],
  ['legacy organizer partition', "organize:'organizer'"],
  ['cloud partition merge', 'payload[CLOUD_PARTITIONS[module]]=localState'],
  ['cloud partition download', 'data[CLOUD_PARTITIONS[module]]'],
  ['active module persistence', 'ACTIVE_MODULE_KEY'],
  ['service worker cache version', 'daily-weekly-planner-v10-']
];
for (const [label, needle] of required) {
  const source = label === 'service worker cache version' ? sw : html;
  if (!source.includes(needle)) throw new Error('Missing application contract: ' + label);
}
if (html.includes('挪威语')) throw new Error('Norwegian category must not be present in app code');
for (const term of ['外语学习','英语','德语','俄语','日语','工作记录','会议','待处理','进行中']) {
  if (!i18n.includes(JSON.stringify(term))) throw new Error('Missing i18n source term: ' + term);
}
if (!changelog.includes('V10.24 成绩与未来双模块')) throw new Error('Missing V10.14 changelog');

const loggingRequired = [
  ['runtime log entry', 'id="open-runtime-logs"'],
  ['runtime log dialog', 'id="runtime-log-dialog"'],
  ['runtime log details', 'id="runtime-log-detail-dialog"'],
  ['runtime log search', 'id="runtime-log-search"'],
  ['runtime log export JSON', 'id="runtime-log-export-json"'],
  ['runtime log export CSV', 'id="runtime-log-export-csv"'],
  ['runtime log clear', 'id="runtime-log-clear"'],
  ['runtime log script', 'runtime-logs.js'],
  ['health check button', 'id="open-health-check"'],
  ['health check dialog', 'id="health-check-dialog"'],
  ['health check script', 'health-check.js'],
  ['Supabase request trace', "start('Cloud','supabaseRequest'"],
  ['data snapshot trace', "traceDataOperation('localModuleSnapshot'"],
  ['whole snapshot validation trace', "traceDataOperation('validateWholeCloudSnapshot'"],
  ['whole snapshot persistence trace', "traceDataOperation('persistWholeLocalSnapshot'"],
  ['runtime log app version', "APP_VERSION='V10."]
];
for (const [label, needle] of loggingRequired) {
  if (!html.includes(needle)) throw new Error('Missing runtime logging contract: ' + label);
}
const viewer = fs.readFileSync('runtime-logs.js', 'utf8');
for (const needle of ['AppLogger.list', 'executionId', 'application/json', 'text/csv', 'setDebug']) {
  if (!viewer.includes(needle)) throw new Error('Missing runtime log viewer capability: ' + needle);
}

const moveRequired = [
  ['move UI exists only in plan edit dialog', 'id="plan-move-field"'],
  ['move destination selector', 'id="plan-move-target"'],
  ['move action button', 'id="plan-move-button"'],
  ['one-way destination allowlist', "const allowed=['work','organize','language','results','future']"],
  ['move only from plan', "if(activeModule!=='plan'||!editingId||!allowed.includes(targetModule))return"],
  ['destination pending status', "status:'待处理'"],
  ['destination has no reminder', "dueAt:''"],
  ['source completion removed', 'next.completions=updateCompletion(next.completions,completionKey(moving),false)'],
  ['destination-first persistence', 'localStorage.setItem(targetKey,JSON.stringify(nextStored))'],
  ['destination rollback values', 'for(const [key,value] of [[SYNC_META_KEY,previousMeta],[targetKey,previousRaw]])'],
  ['destination rollback after a failed write', 'if(written)rollback()'],
  ['move app version', "APP_VERSION='V10."]
];
for (const [label, needle] of moveRequired) {
  if (!html.includes(needle)) throw new Error('Missing plan-to-module move contract: ' + label);
}
for (const term of ['移动到其他模块','工作模块','整理模块','外语学习模块','移动到所选模块']) {
  if (!i18n.includes(JSON.stringify(term))) throw new Error('Missing move i18n source term: ' + term);
}

const globalSearchRequired = [
  ['global search entry point', 'function globalSearch()'],
  ['search delegates to the domain matcher', "findGlobalSearchMatch({snapshots,query,sort:$('sort-order').value})"],
  ['global search button', "$('global-search-button').addEventListener('click',globalSearch)"],
  ['search Enter handler', "event.key==='Enter'"],
  ['clear category filter after match', "$('category-filter').value='all'"],
  ['first match highlighting', 'priority-target-highlight'],
  ['global search app version', "APP_VERSION='V10."]
];
for (const [label, needle] of globalSearchRequired) {
  if (!html.includes(needle)) throw new Error('Missing V10.22 global search contract: ' + label);
}
for (const term of ['全局检索','全局检索：名称、备注或参考网站','请输入检索关键词。','没有找到符合条件的内容。']) {
  if (!i18n.includes(JSON.stringify(term))) throw new Error('Missing global search i18n source term: ' + term);
}
if (!changelog.includes('## V10.22 · global_search')) throw new Error('Missing V10.22 changelog');


const themeRequired = [
 ['default dark theme','<html lang="zh-CN" data-theme="dark">'],
 ['theme preference key',"THEME_KEY='personal-planner:theme:v1'"],
 ['shared theme switch','id="theme-toggle"'],
 ['theme persistence','localStorage.setItem(THEME_KEY,next)'],
 ['blue ordinary periods','.period-tab[data-period="daily"],.period-tab[data-period="weekly"],.period-tab[data-period="monthly"],.period-tab[data-period="yearly"]'],
 ['orange random periods','.period-tab[data-period="daily_random"],.period-tab[data-period="weekly_random"],.period-tab[data-period="monthly_random"]']
];
for (const [label,needle] of themeRequired) if(!html.includes(needle)) throw new Error('Missing V10.23 theme contract: '+label);
for (const term of ['切换到白色主题','切换到黑色主题']) if(!i18n.includes(JSON.stringify(term))) throw new Error('Missing theme i18n source term: '+term);
if(!changelog.includes('## V10.23 · dark_theme_and_period_colors')) throw new Error('Missing V10.23 changelog');
// Category defaults, completion keys and the global-search rules moved to PlannerDomain
// (planner domain batches 1, 4 and 9). Check the real rules instead of source text.
{
  const domain = loadPlannerDomain();
  const same = (actual, expected, label) => assert.deepEqual(JSON.parse(JSON.stringify(actual)), expected, label);
  same(domain.PLAN_DEFAULT_CATEGORIES, ['学习','生活','健康','财务','兴趣','未分类'], 'plan defaults preserve order');
  same(domain.WORK_DEFAULT_CATEGORIES, ['待处理','进行中','已完成','工作记录','会议','其他'], 'work defaults');
  same(domain.LANGUAGE_DEFAULT_CATEGORIES, ['英语','德语','俄语','日语','其他'], 'language defaults');
  same(domain.RESULTS_DEFAULT_CATEGORIES, ['考试成绩','资格证书','学习成果','其他'], 'results defaults');
  same(domain.FUTURE_DEFAULT_CATEGORIES, ['短期目标','中期目标','长期目标','人生愿望','其他'], 'future defaults');
  assert.equal(domain.completionKey('work', { id: 'p1', period: 'daily' }), 'p1|work', 'persistent completion key for non-period modules');
  assert.equal(domain.isCompleted(domain.updateCompletion({ 'p1|work': true }, 'p1|work', false), 'p1|work'), false, 'clearing a completion removes it');
  same(domain.GLOBAL_SEARCH_PERIODS, ['daily','daily_random','weekly','weekly_random','monthly','monthly_random','yearly'], 'seven Plan period priority order');
  assert.ok(domain.planMatchesGlobalQuery({ title: 'Read Book' }, 'book'), 'search title field');
  assert.ok(domain.planMatchesGlobalQuery({ note: 'Weekly Review' }, 'review'), 'search note field');
  assert.ok(domain.planMatchesGlobalQuery({ referenceUrl: 'https://example.com/x' }, 'example.com'), 'search reference URL field');
  assert.ok(!domain.planMatchesGlobalQuery({ title: 'A' }, 'undefined'), 'missing fields count as empty');
  const now = new Date(2026, 11, 10);
  const state = { completions: {}, plans: [
    { id: 'archived', title: 'x', period: 'daily', archivedAt: '2026-12-01' },
    { id: 'expired', title: 'x', period: 'daily_random', cycleId: '2000-01-01' },
    { id: 'current', title: 'x', period: 'daily_random', cycleId: domain.periodKey('daily_random', now) }
  ] };
  same(domain.getGlobalSearchCandidates('plan', state, 'daily', 'default', now).map(p => p.id), [], 'exclude archived records');
  same(domain.getGlobalSearchCandidates('plan', state, 'daily_random', 'default', now).map(p => p.id), ['current'], 'exclude expired random-cycle records');
}
console.log('V10.14 four-module, V10.18 operation tracing, V10.21 move, V10.22 global search and V10.23 theme/period-color checks passed.');
