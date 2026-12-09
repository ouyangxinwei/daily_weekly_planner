import fs from 'node:fs';
import { loadPlannerDomain } from './lib/planner-domain.mjs';
import assert from 'node:assert/strict';

// Runtime code moved from index.html to src/planner/planner-core.js and planner-domain.js; check all three.
const html=fs.readFileSync(new URL('../index.html',import.meta.url),'utf8') + '\n' + fs.readFileSync(new URL('../src/planner/planner-core.js', import.meta.url), 'utf8') + '\n' + fs.readFileSync(new URL('../src/planner/planner-domain.js', import.meta.url), 'utf8');
const i18n=fs.readFileSync(new URL('../i18n.js',import.meta.url),'utf8');
const sw=fs.readFileSync(new URL('../sw.js',import.meta.url),'utf8');
const zh=fs.readFileSync(new URL('../CHANGELOG.md',import.meta.url),'utf8');
const en=fs.readFileSync(new URL('../CHANGELOG.en.md',import.meta.url),'utf8');
const ja=fs.readFileSync(new URL('../CHANGELOG.ja.md',import.meta.url),'utf8');

assert.match(html, /APP_VERSION='V10\.\d+(?:\.\d+)?_[a-z0-9_]+'/);
assert.ok(html.includes('<option value="results">成绩模块</option>'));
assert.ok(html.includes('<option value="future">未来模块</option>'));
assert.ok(html.includes("const allowed=['work','organize','language','results','future'];"));
assert.ok(!html.includes('value="memo"'),'Memo is not a move target');
assert.ok(html.includes("MODULE_KEYS[targetModule]"),'destination uses its independent module storage key');
assert.ok(html.includes("MODULE_CATEGORIES[targetModule]"),'destination uses its own category set');
assert.ok(html.includes("status:'待处理'"),'moved record starts incomplete');
assert.ok(html.includes("next.plans.splice(index,1)"),'source plan is removed after successful destination save');
assert.ok(html.includes("if(!ok){"),'destination write is rolled back if source deletion fails');
assert.ok(i18n.includes('"成绩模块":"Results module"'));
assert.ok(i18n.includes('"未来模块":"Future module"'));
assert.ok(i18n.includes('"成绩模块":"成績モジュール"'));
assert.ok(i18n.includes('"未来模块":"未来モジュール"'));
assert.ok(sw.includes('daily-weekly-planner-v10-'));
assert.ok(html.includes('const PAGE_SIZE=10'));
const noteIndex=html.indexOf('id=\"plan-note\"');
assert.ok(noteIndex>html.indexOf('id=\"plan-title\"')&&noteIndex<html.indexOf('id=\"plan-period\"'),'plan notes appear between title and period');
assert.ok(html.includes('id=\"plan-note\" name=\"note\" rows=\"10\"'),'plan notes default to ten rows');
assert.ok(html.includes('#plan-dialog #plan-note{min-height:200px'),'plan note editor has expanded height');
assert.ok(html.includes('const rows=getCurrentListData().plans;'),'PDF export includes all filtered records, not only the current page');
assert.ok(html.includes('function render(){renderStarSummary();const {allPeriodPlans,plans}=getCurrentListData();'),'list rendering uses the shared filter/sort result');
assert.ok(html.includes('rows.map((plan,index)=>'),'PDF export maps full plan records');
assert.ok(html.includes('id="pagination-controls"'));
assert.ok(html.includes('renderPagination(page,plans.length,pageCount,pageKey)'));
// Pagination math moved to PlannerDomain.getPagination (planner domain batch 7); check the wiring and the rule.
assert.ok(html.includes('const visiblePlans=plans.slice(pager.startIndex,pager.endIndex)'));
{
  const pager = loadPlannerDomain().getPagination({ total: 23, page: 3, pageSize: 10 });
  assert.equal(pager.startIndex, 20);
  assert.equal(pager.endIndex, 30);
  assert.equal(pager.lastItem, 23);
}
assert.ok(html.includes("activeModule==='plan'?activePeriod:'list'"));
assert.ok(i18n.includes('"上一页":"Previous"'));
assert.ok(i18n.includes('"下一页":"次のページ"'));
assert.ok(zh.includes('# V10.29'));
assert.ok(en.includes('# V10.29'));
assert.ok(ja.includes('# V10.29'));
console.log('V10.27 plan move destination checks passed.');
