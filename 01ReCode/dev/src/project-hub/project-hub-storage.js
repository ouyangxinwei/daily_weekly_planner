import { validateRegistry } from './project-hub-validation.js';

export const PROJECT_HUB_STORAGE_KEY = 'planner:project-hub:registry:v1';

export function createEmptyRegistry(now = new Date().toISOString()) {
  return {
    schemaVersion: '1.0.0',
    registryId: 'personal-project-hub',
    revision: 0,
    updatedAt: now,
    numbering: { nextApp: 1, nextGame: 1 },
    projects: []
  };
}

export function loadRegistry() {
  let raw;
  try {
    raw = localStorage.getItem(PROJECT_HUB_STORAGE_KEY);
  } catch (error) {
    return { ok: false, registry: null, error: 'Browser storage is unavailable.', cause: error };
  }
  if (raw === null) return { ok: true, registry: createEmptyRegistry(), isNew: true };
  let registry;
  try {
    registry = JSON.parse(raw);
  } catch (error) {
    return { ok: false, registry: null, error: 'Stored project data is not valid JSON.', cause: error };
  }
  const errors = validateRegistry(registry);
  if (errors.length) return { ok: false, registry: null, error: 'Stored project data failed validation.', details: errors };
  return { ok: true, registry, isNew: false };
}

export function saveRegistry(registry) {
  const errors = validateRegistry(registry);
  if (errors.length) return { ok: false, error: 'Registry validation failed.', details: errors };
  try {
    localStorage.setItem(PROJECT_HUB_STORAGE_KEY, JSON.stringify(registry));
    return { ok: true };
  } catch (error) {
    return { ok: false, error: 'Unable to save project data. Existing data was not intentionally cleared.', cause: error };
  }
}