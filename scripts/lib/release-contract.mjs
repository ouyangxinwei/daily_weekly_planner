// Shared release-identifier checks for the historical validate-v10.xx scripts.
//
// Older validators pinned exact version lists or a two-part APP_VERSION ("V10.37_name"). The app
// now uses three-part versions ("V10.73.35_name") and later releases kept breaking those pins.
// Each validator should only assert that the identifiers are well-formed and that the current
// release is at least the release that introduced the feature it checks.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const root = new URL('../../', import.meta.url);
const read = path => readFileSync(new URL(path, root), 'utf8');

// APP_VERSION='V10.73.35_documentation_alignment' or legacy 'V10.37_name'.
export const APP_VERSION_RE = /APP_VERSION='V(\d+)\.(\d+)(?:\.(\d+))?_[a-z0-9_]+'/;
// const CACHE_NAME = 'daily-weekly-planner-v10-73-43-planner-domain-batches-7-10'
export const CACHE_NAME_RE = /const CACHE_NAME = 'daily-weekly-planner-v(\d+)-(\d+)(?:-\d+)*-[a-z0-9-]+'/;

function atLeast([major, minor], [minMajor, minMinor]) {
  return major > minMajor || (major === minMajor && minor >= minMinor);
}

// Runtime APP_VERSION from index.html and/or the planner core (both are checked when present).
export function assertAppVersionAtLeast(minMajor, minMinor, sources = [read('index.html'), read('src/planner/planner-core.js')]) {
  const found = sources.map(source => source.match(APP_VERSION_RE)).filter(Boolean);
  assert.ok(found.length > 0, 'APP_VERSION is defined');
  for (const match of found) {
    assert.ok(atLeast([Number(match[1]), Number(match[2])], [minMajor, minMinor]),
      `APP_VERSION ${match[0]} is at least V${minMajor}.${minMinor}`);
  }
}

// Service worker cache name is well-formed and not older than the given release.
export function assertCacheNameAtLeast(minMajor, minMinor, sw = read('sw.js')) {
  const match = sw.match(CACHE_NAME_RE);
  assert.ok(match, 'sw.js CACHE_NAME is well-formed');
  assert.ok(atLeast([Number(match[1]), Number(match[2])], [minMajor, minMinor]),
    `CACHE_NAME is at least v${minMajor}-${minMinor}`);
}

// VERSION and package.json agree and are not older than the given release.
export function assertPackageVersionAtLeast(minMajor, minMinor) {
  const version = read('VERSION').trim();
  const pkg = JSON.parse(read('package.json'));
  assert.match(version, /^\d+\.\d+\.\d+$/);
  assert.equal(pkg.version, version, 'package.json version matches VERSION');
  const [major, minor] = version.split('.').map(Number);
  assert.ok(atLeast([major, minor], [minMajor, minMinor]), `VERSION ${version} is at least ${minMajor}.${minMinor}`);
}
