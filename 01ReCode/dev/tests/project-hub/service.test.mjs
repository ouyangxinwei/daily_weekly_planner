import assert from 'node:assert/strict';
import { beforeEach, test } from 'node:test';
import { createProjectHubService } from '../../src/project-hub/project-hub-service.js';
import { readRawValue, STORAGE_KEY } from '../../src/project-hub/project-hub-storage.js';

let failWrites;
beforeEach(() => {
  const values = new Map();
  failWrites = false;
  globalThis.localStorage = {
    getItem: key => values.get(key) ?? null,
    setItem(key, value) {
      if (failWrites) throw new Error('storage is full');
      values.set(key, value);
    }
  };
});

const input = (fields = {}) => ({
  type: 'app', name: 'Sample', description: '', status: 'planned', priority: 'normal', repoMode: 'none', repoUrl: '',
  defaultBranch: 'main', visibility: 'unknown', projectPath: '', techStack: '', tags: '', notes: '', ...fields
});
const shared = (projectPath, fields) => input({ repoMode: 'monorepo', repoUrl: 'https://github.com/octocat/workspace', projectPath, ...fields });
const ids = service => service.getRegistry().projects.map(project => project.id);

test('APP and GAME have their own numbers', () => {
  const service = createProjectHubService();
  assert.equal(service.initialize().ok, true);
  for (const type of ['app', 'game', 'app']) assert.equal(service.create(input({ type })).ok, true);
  assert.deepEqual(ids(service), ['ooooApp01', 'ooooGame01', 'ooooApp02']);
  assert.deepEqual(createProjectHubService().getRegistry(), service.getRegistry(), 'everything is stored');
});

test('an update keeps the number and type; an empty name becomes the number', () => {
  const service = createProjectHubService();
  service.create(input());
  service.update('ooooApp01', input({ type: 'game', name: ' ', status: 'active', tags: 'a，b, a,' }));
  const project = service.getProject('ooooApp01');
  assert.deepEqual([project.type, project.name, project.status, project.tags], ['app', 'ooooApp01', 'active', ['a', 'b']]);
  assert.equal(service.update('ooooApp09', input()).code, 'noProject');
});

test('archived numbers are not used again', () => {
  const service = createProjectHubService();
  service.create(input());
  service.setStatus('ooooApp01', 'archived');
  service.create(input());
  assert.deepEqual(ids(service), ['ooooApp01', 'ooooApp02']);
});

test('repository addresses are checked and shortened', () => {
  const service = createProjectHubService();
  for (const repoUrl of ['', 'http://github.com/a/b', 'https://example.com/a/b', 'https://github.com/a', 'https://github.com/a/b/c']) {
    assert.equal(service.create(input({ repoMode: 'standalone', repoUrl })).code, 'invalidRepo', repoUrl);
  }
  service.create(input({ repoMode: 'standalone', repoUrl: 'https://github.com/a/b.git?x=1', projectPath: 'ignored' }));
  const { url, projectPath } = service.getProject('ooooApp01').repository;
  assert.deepEqual([url, projectPath], ['https://github.com/a/b', '']);
});

test('one directory of a shared repository belongs to one project', () => {
  const service = createProjectHubService();
  assert.equal(service.create(shared('apps/one')).ok, true);
  assert.equal(service.create(shared('Apps/One')).ok, false);
  assert.equal(service.create(shared('../outside')).ok, false);
  assert.equal(service.create(shared('apps/two')).ok, true);
  assert.deepEqual(ids(service), ['ooooApp01', 'ooooApp02'], 'a refused project uses no number');
});

test('importing an older backup never moves the numbers back', () => {
  const service = createProjectHubService();
  service.create(input());
  const backup = service.getRegistry();
  service.create(input());
  service.create(input({ type: 'game' }));
  assert.equal(service.importRegistry(backup).ok, true);
  assert.deepEqual(ids(service), ['ooooApp01']);
  assert.deepEqual([service.getNextId('app'), service.getNextId('game')], ['ooooApp03', 'ooooGame02']);
});

test('a wrong import or a failed save changes nothing', () => {
  const service = createProjectHubService();
  service.create(input());
  const before = service.getRegistry();
  assert.equal(service.importRegistry({ ...before, numbering: { nextApp: 1, nextGame: 1 } }).ok, false);
  failWrites = true;
  assert.equal(service.create(input()).code, 'saveFailed');
  assert.deepEqual(service.getRegistry(), before);
});

test('unreadable data is kept until a valid backup is imported', () => {
  const empty = createProjectHubService().getRegistry();
  localStorage.setItem(STORAGE_KEY, '{broken');
  const service = createProjectHubService();
  assert.equal(service.loadResult.ok, false);
  assert.equal(service.create(input()).code, 'noData');
  assert.equal(readRawValue(), '{broken');
  assert.equal(service.importRegistry(empty).ok, true);
  assert.equal(createProjectHubService().loadResult.ok, true);
});

test('refresh adopts data of another tab, but not unusable data', () => {
  const first = createProjectHubService();
  first.initialize();
  createProjectHubService().create(input());
  assert.equal(first.refresh(), true);
  assert.equal(first.getNextId('app'), 'ooooApp02');
  localStorage.setItem(STORAGE_KEY, '{broken');
  assert.equal(first.refresh(), false);
  assert.deepEqual(ids(first), ['ooooApp01']);
});
