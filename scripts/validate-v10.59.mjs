import assert from 'node:assert/strict';
import { assertAppVersionAtLeast, assertCacheNameAtLeast, assertPackageVersionAtLeast } from './lib/release-contract.mjs';
import { readFileSync } from 'node:fs';

const read = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8');
const website = read('src/company/company-website.js');
const business = read('src/company/company-business.js');
const records = read('src/company/company-records-workspace.js');
const api = read('supabase/functions/company-api/index.ts');
const version = read('VERSION').trim();
const pkg = JSON.parse(read('package.json'));
const sw = read('sw.js');
const index = read('index.html');

// Release identifiers: assert format and a minimum version instead of a pinned list (see scripts/lib/release-contract.mjs).
assertPackageVersionAtLeast(10, 59);
assert.equal(pkg.version, version);
assertAppVersionAtLeast(10, 59);
assertCacheNameAtLeast(10, 59);

assert.match(records, /function openAttachments\(record\)/);
assert.match(records, /window\.CompanyRecords = Object\.freeze\(\{[^}]*openAttachments/);
assert.match(records, /\/files\/upload-url/);
assert.match(records, /\/files\/abort/);
assert.match(records, /\/download-url/);
assert.doesNotMatch(records, /localStorage|sessionStorage|indexedDB/i);

assert.match(website, /attachments:\{zh:'附件',en:'Attachments',ja:'添付ファイル'\}/);
assert.match(website, /window\.CompanyRecords\?\.openAttachments\(customer\)/);
assert.match(website, /actions\.append\(projectsButton,followupsButton,attachmentsButton,(?:historyButton,)?edit,remove\)/);

assert.match(business, /attachments:'附件'/);
assert.match(business, /attachments:'Attachments'/);
assert.match(business, /attachments:'添付ファイル'/);
assert.match(business, /window\.CompanyRecords\?\.openAttachments\(record\)/);

for (const type of ['customer', 'project', 'task', 'follow_up', 'transaction', 'document']) {
  assert.match(api, new RegExp('"' + type + '"'));
}
assert.match(api, /const ATTACHABLE_RECORD_TYPES = new Set\(\["customer", "project", "task", "follow_up", "transaction", "document"\]\)/);
assert.match(api, /const MAX_FILE_BYTES = 10 \* 1024 \* 1024/);

console.log('V10.59 company entity attachment validation passed.');
