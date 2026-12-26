// Reads and writes the registry in this browser. The key and format are fixed by the design document.
import { validateRegistry } from './project-hub-validation.js';

export const STORAGE_KEY = 'planner:project-hub:registry:v1';

const createEmptyRegistry = () => ({
  schemaVersion: '1.0.0',
  registryId: 'personal-project-hub',
  revision: 0,
  updatedAt: new Date().toISOString(),
  numbering: { nextApp: 1, nextGame: 1 },
  projects: []
});

export function readRawValue() {
  try { return localStorage.getItem(STORAGE_KEY); } catch { return null; }
}

// { ok, isNew, registry, details }. Unreadable data is reported and never changed.
export function loadRegistry() {
  const unreadable = (details = []) => ({ ok: false, isNew: false, registry: null, details });
  let registry;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw === null) return { ok: true, isNew: true, registry: createEmptyRegistry(), details: [] };
    registry = JSON.parse(raw);
  } catch {
    return unreadable();
  }
  const details = validateRegistry(registry);
  return details.length ? unreadable(details) : { ok: true, isNew: false, registry, details };
}

export function saveRegistry(registry) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(registry));
    return { ok: true };
  } catch {
    return { ok: false, code: 'saveFailed' };
  }
}
