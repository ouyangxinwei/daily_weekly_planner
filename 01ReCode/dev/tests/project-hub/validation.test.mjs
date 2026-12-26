import assert from 'node:assert/strict';
import { test } from 'node:test';
import { validateRegistry } from '../../src/project-hub/project-hub-validation.js';

const now = '2026-12-25T12:00:00.000Z';
function registry(projects = [], numbering = { nextApp: 1, nextGame: 1 }) {
  return {
    schemaVersion: '1.0.0',
    registryId: 'personal-project-hub',
    revision: 0,
    updatedAt: now,
    numbering,
    projects
  };
}
function project(overrides = {}) {
  return {
    id: 'ooooApp01',
    type: 'app',
    name: 'Sample APP',
    description: '',
    status: 'planned',
    repository: null,
    techStack: [],
    tags: [],
    priority: 'normal',
    createdAt: now,
    updatedAt: now,
    notes: '',
    ...overrides
  };
}
const paths = errors => errors.map(error => error.path);

test('accepts an empty registry with initial counters', () => {
  assert.deepEqual(validateRegistry(registry()), []);
});

test('accepts one standalone project and independent APP/GAME counters', () => {
  const item = project({
    repository: {
      provider: 'github',
      mode: 'standalone',
      owner: 'octocat',
      name: 'sample-app',
      url: 'https://github.com/octocat/sample-app',
      defaultBranch: 'main',
      visibility: 'public',
      projectPath: ''
    }
  });
  assert.deepEqual(validateRegistry(registry([item], { nextApp: 2, nextGame: 1 })), []);
});

test('rejects ID 00, non-canonical IDs and type-prefix mismatch', () => {
  assert.ok(paths(validateRegistry(registry([project({ id: 'ooooApp00' })]))).includes('projects[0].id'));
  assert.ok(paths(validateRegistry(registry([project({ id: 'ooooApp1' })]))).includes('projects[0].id'));
  assert.ok(paths(validateRegistry(registry([project({ id: 'ooooGame01' })]))).includes('projects[0].type'));
});

test('rejects nested project collections and unknown project fields', () => {
  const errors = validateRegistry(registry([project({ children: [] })]));
  assert.ok(paths(errors).includes('projects[0]'));
});

test('rejects a numbering counter that can reuse an existing ID', () => {
  const errors = validateRegistry(registry([project()], { nextApp: 1, nextGame: 1 }));
  assert.ok(paths(errors).includes('numbering.nextApp'));
});

test('rejects repository URL owner/name mismatch', () => {
  const item = project({
    repository: {
      provider: 'github',
      mode: 'standalone',
      owner: 'different-owner',
      name: 'sample-app',
      url: 'https://github.com/octocat/sample-app',
      defaultBranch: 'main',
      visibility: 'public',
      projectPath: ''
    }
  });
  assert.ok(paths(validateRegistry(registry([item], { nextApp: 2, nextGame: 1 }))).includes('projects[0].repository.url'));
});

test('rejects duplicate paths inside the same monorepo', () => {
  const repo = {
    provider: 'github',
    mode: 'monorepo',
    owner: 'octocat',
    name: 'workspace',
    url: 'https://github.com/octocat/workspace',
    defaultBranch: 'main',
    visibility: 'public',
    projectPath: 'apps/client'
  };
  const errors = validateRegistry(registry([
    project({ repository: repo }),
    project({ id: 'ooooApp02', name: 'Second APP', repository: { ...repo, projectPath: 'apps/client' } })
  ], { nextApp: 3, nextGame: 1 }));
  assert.ok(paths(errors).includes('projects[1].repository.projectPath'));
});

test('accepts separate directories in one shared repository', () => {
  const base = {
    provider: 'github',
    mode: 'monorepo',
    owner: 'octocat',
    name: 'workspace',
    url: 'https://github.com/octocat/workspace',
    defaultBranch: 'main',
    visibility: 'public'
  };
  const errors = validateRegistry(registry([
    project({ repository: { ...base, projectPath: 'apps/client' } }),
    project({ id: 'ooooApp02', name: 'Admin', repository: { ...base, projectPath: 'apps/admin' } })
  ], { nextApp: 3, nextGame: 1 }));
  assert.deepEqual(errors, []);
});
