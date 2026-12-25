import { validateRegistry } from './project-hub-validation.js';

export const STORAGE_KEY = 'planner:project-hub:registry:v1';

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
  try { raw = localStorage.getItem(STORAGE_KEY); }
  catch (error) { return { ok: false, isNew: false, registry: null, error: 'Browser storage is unavailable.', cause: error }; }
  if (raw === null) return { ok: true, isNew: true, registry: createEmptyRegistry() };
  let registry;
  try { registry = JSON.parse(raw); }
  catch (error) { return { ok: false, isNew: false, registry: null, error: 'Stored Project Hub data is not valid JSON.', cause: error }; }
  const errors = validateRegistry(registry);
  if (errors.length) return { ok: false, isNew: false, registry: null, error: 'Stored Project Hub data failed validation.', details: errors };
  return { ok: true, isNew: false, registry };
}

export function saveRegistry(registry) {
  const errors = validateRegistry(registry);
  if (errors.length) return { ok: false, code: 'saveFailed', error: 'Registry validation failed.', details: errors };
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(registry));
    return { ok: true };
  } catch (error) {
    return { ok: false, code: 'saveFailed', error: 'Unable to save Project Hub data. Existing data was not intentionally cleared.', cause: error };
  }
}


export function exportRawStoredValue() {
  try { return localStorage.getItem(STORAGE_KEY); }
  catch { return null; }
}
