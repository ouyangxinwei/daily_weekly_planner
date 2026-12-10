import fs from 'node:fs';
import assert from 'node:assert/strict';
import { loadPlannerDomain } from './lib/planner-domain.mjs';
import { assertAppVersionAtLeast, assertCacheNameAtLeast, assertPackageVersionAtLeast } from './lib/release-contract.mjs';

const html = fs.readFileSync('index.html', 'utf8');
const core = fs.readFileSync('src/planner/planner-core.js', 'utf8');
const app = html + '\n' + core;
if (!html.includes('src="./src/planner/planner-core.js"') || !/APP_VERSION='V\d+\.\d+\.\d+_/.test(core)) throw new Error('Planner core extraction or runtime version is missing.');
const i18n = fs.readFileSync('i18n.js', 'utf8');
const sw = fs.readFileSync('sw.js', 'utf8');
const changelog = fs.readFileSync('CHANGELOG.md', 'utf8');

const required = [
  ["planner local key", "KEY='personal-planner:v1'"],
  ["organizer local key", "ORGANIZE_KEY='personal-organizer:v1'"],
  ["module switching", "function switchModule(module)"],
  ["module-specific JSON backup", "moduleType:activeModule"],
  // Generalised in later versions: every non-plan module (including organize) only accepts its own backups.
  ["organizer backup import guard", "if(activeModule!=='plan'&&raw?.moduleType!==activeModule)throw"],
  ["organizer cloud partition", "organize:'organizer'"],
  // Now a loop over CLOUD_PARTITIONS (organize -> 'organizer') that keeps every other module's cloud data.
  ["planner upload preserves organizer", "const key=CLOUD_PARTITIONS[m];if(remote&&remote[key])payload[key]=remote[key]"],
  ["organizer upload preserves planner", "loadModuleState('plan')"],
  ["hidden plan period in organizer", ".organize-mode .periods"],
  ["V10.13 changelog", "## V10.13 · organize_module"]
];

for (const [label, needle] of required) {
  const source = label === "V10.13 changelog" ? changelog : app;
  if (!source.includes(needle)) throw new Error("Missing V10.13 requirement: " + label);
}
if (!i18n.includes('"整理":"Organize"') || !i18n.includes('"整理":"整理"')) {
  throw new Error("Missing English/Japanese organization labels");
}
assertCacheNameAtLeast(10, 13);

// Organizer defaults and the flat (period-independent) list moved to PlannerDomain; check the real rules.
{
  const domain = loadPlannerDomain();
  assert.deepEqual(JSON.parse(JSON.stringify(domain.ORGANIZE_DEFAULT_CATEGORIES)), ['书籍','电子产品','软件/APP','网站','其他'], 'five organizer defaults');
  const plans = [{ id: 'd', period: 'daily' }, { id: 'w', period: 'weekly' }];
  assert.deepEqual(domain.getActiveTabPlans(plans, 'organize', 'daily').map(p => p.id), ['d', 'w'], 'flat organizer list ignores the plan period');
  assert.deepEqual(domain.getActiveTabPlans(plans, 'plan', 'daily').map(p => p.id), ['d'], 'plan module still filters by period');
}
console.log("V10.13 static module-isolation checks passed.");
