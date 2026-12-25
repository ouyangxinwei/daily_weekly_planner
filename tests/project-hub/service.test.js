import test, { beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { createProjectHubService } from '../../src/project-hub/project-hub-service.js';
import { STORAGE_KEY } from '../../src/project-hub/project-hub-storage.js';

function memoryStorage() {
  const values = new Map();
  return {
    getItem(key) { return values.has(key) ? values.get(key) : null; },
    setItem(key, value) { values.set(key, String(value)); },
    removeItem(key) { values.delete(key); }
  };
}
beforeEach(() => { globalThis.localStorage = memoryStorage(); });

const input = (overrides = {}) => ({
  type: 'app', name: 'Sample APP', description: 'Test project', status: 'planned',
  priority: 'normal', repoMode: 'none', repoUrl: '', defaultBranch: 'main',
  visibility: 'unknown', projectPath: '', techStack: 'JavaScript', tags: 'test',
  notes: '', ...overrides
});

test('creates an isolated empty registry and assigns independent APP/GAME IDs', () => {
  const service = createProjectHubService();
  assert.equal(service.loadResult.ok, true);
  assert.equal(service.loadResult.isNew, true);
  assert.equal(service.initialize().ok, true);
  assert.equal(service.getNextId('app'), 'ooooApp01');
  assert.equal(service.getNextId('game'), 'ooooGame01');
  assert.equal(localStorage.getItem(STORAGE_KEY) !== null, true);
});

test('creates projects with monotonic type-specific numbering', () => {
  const service = createProjectHubService();
  service.initialize();
  const app = service.create(input());
  const game = service.create(input({ type: 'game', name: 'Sample Game' }));
  const nextApp = service.create(input({ name: 'Second APP' }));
  assert.equal(app.registry.projects[0].id, 'ooooApp01');
  assert.equal(game.registry.projects[1].id, 'ooooGame01');
  assert.equal(nextApp.registry.projects[2].id, 'ooooApp02');
  assert.equal(nextApp.registry.numbering.nextApp, 3);
  assert.equal(nextApp.registry.numbering.nextGame, 2);
});

test('updates editable fields without changing the permanent project ID', () => {
  const service = createProjectHubService();
  service.initialize();
  service.create(input());
  const result = service.update('ooooApp01', input({ name: 'Renamed APP', status: 'active' }));
  assert.equal(result.ok, true);
  assert.equal(result.registry.projects[0].id, 'ooooApp01');
  assert.equal(result.registry.projects[0].name, 'Renamed APP');
  assert.equal(result.registry.projects[0].status, 'active');
});

test('archives and restores a project without recycling its number', () => {
  const service = createProjectHubService();
  service.initialize();
  service.create(input());
  assert.equal(service.setStatus('ooooApp01', 'archived').ok, true);
  assert.equal(service.setStatus('ooooApp01', 'planned').ok, true);
  const next = service.create(input({ name: 'Next APP' }));
  assert.equal(next.registry.projects[1].id, 'ooooApp02');
});

test('rejects invalid import without modifying the current registry', () => {
  const service = createProjectHubService();
  service.initialize();
  service.create(input());
  const before = service.exportRegistry();
  const invalid = JSON.parse(JSON.stringify(before));
  invalid.numbering.nextApp = 1;
  const result = service.importRegistry(invalid);
  assert.equal(result.ok, false);
  assert.deepEqual(service.exportRegistry(), before);
});

test('recovers invalid stored JSON only after preserving the raw backup value', () => {
  localStorage.setItem(STORAGE_KEY, '{broken json');
  const service = createProjectHubService();
  assert.equal(service.loadResult.ok, false);
  assert.equal(service.exportRawStoredValue(), '{broken json');
  const valid = {
    schemaVersion: '1.0.0', registryId: 'personal-project-hub', revision: 0,
    updatedAt: new Date().toISOString(), numbering: { nextApp: 1, nextGame: 1 }, projects: []
  };
  const restored = service.importRegistry(valid);
  assert.equal(restored.ok, true);
  assert.equal(service.getRegistry().projects.length, 0);
});

test('importing an older backup never moves the numbering back', () => {
  const service = createProjectHubService();
  service.initialize();
  service.create(input());
  const backup = service.exportRegistry();
  service.create(input({ name: 'Second APP' }));
  service.create(input({ type: 'game', name: 'Sample Game' }));
  const result = service.importRegistry(backup);
  assert.equal(result.ok, true);
  assert.equal(result.registry.projects.length, 1);
  assert.equal(service.getNextId('app'), 'ooooApp03');
  assert.equal(service.getNextId('game'), 'ooooGame02');
});

test('refresh adopts data saved by another tab and rejects unusable data', () => {
  const first = createProjectHubService();
  first.initialize();
  const second = createProjectHubService();
  second.create(input());
  assert.equal(first.refresh(), true);
  assert.equal(first.getNextId('app'), 'ooooApp02');
  localStorage.setItem(STORAGE_KEY, '{broken json');
  assert.equal(first.refresh(), false);
  assert.equal(first.getRegistry().projects.length, 1);
});
