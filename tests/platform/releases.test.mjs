// The version numbers of the app and the release notes in releases.json.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { APP_VERSION, CHANGE_TYPES, releaseHistory } from '../../src/platform/release-info.js';

const LANGUAGES = ['zh', 'en', 'ja'];
const read = path => readFileSync(new URL('../../' + path, import.meta.url), 'utf8');
const releases = JSON.parse(read('releases.json'));
const numbers = release => release.version.split('.').map(Number);
const newer = (a, b) => numbers(a).map((part, i) => part - numbers(b)[i]).find(difference => difference) > 0;

test('the newest release is the version of the app, of VERSION and of package.json', () => {
  const { version } = releases[0];
  assert.equal(APP_VERSION, 'V' + version);
  assert.equal(read('VERSION').trim(), version);
  assert.equal(JSON.parse(read('package.json')).version, version);
});

test('versions have three numbers and go from new to old without repeats', () => {
  for (const release of releases) assert.match(release.version, /^\d+\.\d+\.\d+$/);
  for (let i = 1; i < releases.length; i++) {
    assert.ok(newer(releases[i - 1], releases[i]), releases[i - 1].version + ' before ' + releases[i].version);
  }
});

test('every release has a date and all three languages', () => {
  for (const release of releases) {
    assert.match(release.date, /^\d{4}-\d{2}-\d{2}$/, release.version);
    for (const language of LANGUAGES) {
      assert.ok(release.title[language], release.version + ' title ' + language);
      if (release.notes) assert.ok(release.notes[language].length, release.version + ' notes ' + language);
    }
  }
});

test('from 11.0.0 every change has a type and all three languages', () => {
  for (const release of releases.filter(release => numbers(release)[0] >= 11)) {
    assert.ok(release.changes?.length, release.version);
    for (const change of release.changes) {
      assert.ok(change.type in CHANGE_TYPES, release.version + ' type ' + change.type);
      for (const language of LANGUAGES) assert.ok(change[language], release.version + ' ' + language);
    }
  }
});

test('the window gets a title and the lines in the chosen language', () => {
  const sample = [
    { version: '11.0.0', date: '2026-01-02', title: { ja: '題' }, changes: [{ type: 'fixed', ja: '本文' }] },
    { version: '10.0.0', date: '2026-01-01', title: {}, notes: { ja: ['古い'] } }
  ];
  assert.deepEqual(releaseHistory(sample, 'ja'), [
    { title: 'V11.0.0 · 題 · 2026-01-02', items: ['修正：本文'] },
    { title: 'V10.0.0 · 2026-01-01', items: ['古い'] }
  ]);
});
