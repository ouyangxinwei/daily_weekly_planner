import fs from 'node:fs';
import assert from 'node:assert/strict';

const html=fs.readFileSync('index.html','utf8');
const js=fs.readFileSync('src/repository-management/repository-management.js','utf8');
const css=fs.readFileSync('src/repository-management/repository-management.css','utf8');
// The personal repository list is intentionally kept out of the public repo
// (docs/repository-management.md): users import their own JSON. Validate the
// seed only when a local copy exists, and always assert the app never ships it.
const seedPath='data/repositories.seed.json';
const seed=fs.existsSync(seedPath)?JSON.parse(fs.readFileSync(seedPath,'utf8')):null;
const sw=fs.readFileSync('sw.js','utf8');
const pkg=JSON.parse(fs.readFileSync('package.json','utf8'));
const version=fs.readFileSync('VERSION','utf8').trim();

if(seed){
  assert.equal(seed.type,'oooo.repository-management');
  assert.equal(seed.version,1);
  assert.equal(seed.repositories.length,16);
  assert.equal(new Set(seed.repositories.map(x=>x.url)).size,16);
  for(const item of seed.repositories){
    assert.match(item.url,/^https:\/\/github\.com\/[^/]+\/[^/]+$/);
    assert.equal(item.status,'待整理');
    assert.ok(item.tags.includes('待核实'));
    assert.deepEqual(item.techStack,[]);
  }
}
assert.ok(!html.includes('repositories.seed.json'),'index.html must not load the private seed list');
assert.ok(!js.includes('repositories.seed.json'),'repository management must not auto-load the private seed list');
assert.ok(html.includes('id="open-repository-management"'));
assert.ok(html.includes('id="repository-management-dialog"'));
assert.ok(html.includes('./src/repository-management/repository-management.css'));
assert.ok(html.includes('./src/repository-management/repository-management.js'));
assert.ok(js.includes("PlannerCompanyContext"));
assert.ok(js.includes("oooo.repository-management"));
assert.ok(js.includes("pendingImport"));
assert.ok(js.includes("confirmImport"));
assert.ok(js.includes("URL"));
assert.ok(css.includes('#repository-management-dialog'));
assert.ok(sw.includes('./src/repository-management/repository-management.js'));
assert.ok(sw.includes('./src/repository-management/repository-management.css'));
assert.ok(!sw.includes('data/repositories.seed.json'));
assert.match(version,/^\d+\.\d+\.\d+$/);
assert.equal(pkg.version,version);
assert.match(html,/APP_VERSION='V\d+\.\d+\.\d+_/);
console.log(`V10.67 repository management validation passed (${seed?'16 local seed repositories, ':'no local seed file (expected; private list not in repo), '}import guard, UI assets, version).`);
