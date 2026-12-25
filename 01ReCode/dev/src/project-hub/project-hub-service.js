import { createEmptyRegistry, loadRegistry, saveRegistry } from './project-hub-storage.js';
import { validateRegistry } from './project-hub-validation.js';

const clone = value => JSON.parse(JSON.stringify(value));
const cleanList = value => [...new Set(String(value || '').split(',').map(item => item.trim()).filter(Boolean))];

export function getNextProjectId(registry, type) {
  const key = type === 'app' ? 'nextApp' : 'nextGame';
  const prefix = type === 'app' ? 'ooooApp' : 'ooooGame';
  const number = registry.numbering[key];
  return prefix + String(number).padStart(2, '0');
}

function repositoryFromInput(input) {
  if (input.repoMode === 'none') return null;
  let url;
  try { url = new URL(input.repoUrl); } catch { throw new Error('Please enter a valid GitHub repository URL.'); }
  if (url.protocol !== 'https:' || url.hostname !== 'github.com') throw new Error('Repository URL must use https://github.com/.');
  const parts = url.pathname.split('/').filter(Boolean);
  if (parts.length < 2) throw new Error('Repository URL must include owner and repository name.');
  const owner = parts[0];
  const name = parts[1].replace(/\.git$/i, '');
  const projectPath = input.repoMode === 'monorepo' ? String(input.projectPath || '').trim() : '';
  return {
    provider: 'github',
    mode: input.repoMode,
    owner,
    name,
    url: `https://github.com/${owner}/${name}`,
    defaultBranch: String(input.defaultBranch || 'main').trim() || 'main',
    visibility: input.visibility || 'unknown',
    projectPath
  };
}

export function createProjectHubService() {
  const loaded = loadRegistry();
  let registry = loaded.ok ? loaded.registry : null;

  function persist(next) {
    next.revision = registry.revision + 1;
    next.updatedAt = new Date().toISOString();
    const errors = validateRegistry(next);
    if (errors.length) return { ok: false, error: errors.map(item => `${item.path}: ${item.message}`).join('\n') };
    const result = saveRegistry(next);
    if (!result.ok) return { ok: false, error: result.error, details: result.details };
    registry = next;
    return { ok: true, registry: clone(registry) };
  }

  function requireRegistry() {
    if (!registry) throw new Error('Project registry is unavailable. Import a valid JSON backup to recover it.');
  }

  return {
    loadResult: loaded,
    getRegistry: () => registry ? clone(registry) : null,
    getNextId(type) {
      requireRegistry();
      return getNextProjectId(registry, type);
    },
    initializeEmpty() {
      requireRegistry();
      if (!loaded.isNew) return { ok: true };
      const result = saveRegistry(registry);
      return result.ok ? { ok: true } : result;
    },
    create(input) {
      requireRegistry();
      const next = clone(registry);
      const type = input.type === 'game' ? 'game' : 'app';
      const id = getNextProjectId(next, type);
      const now = new Date().toISOString();
      const project = {
        id,
        type,
        name: String(input.name || id).trim() || id,
        description: String(input.description || '').trim(),
        status: input.status || 'planned',
        repository: repositoryFromInput(input),
        techStack: cleanList(input.techStack),
        tags: cleanList(input.tags),
        priority: input.priority || 'normal',
        createdAt: now,
        updatedAt: now,
        notes: String(input.notes || '').trim()
      };
      next.projects.push(project);
      if (type === 'app') next.numbering.nextApp += 1;
      else next.numbering.nextGame += 1;
      return persist(next);
    },
    update(id, input) {
      requireRegistry();
      const next = clone(registry);
      const index = next.projects.findIndex(project => project.id === id);
      if (index < 0) return { ok: false, error: 'Project not found.' };
      const current = next.projects[index];
      next.projects[index] = {
        ...current,
        name: String(input.name || current.id).trim() || current.id,
        description: String(input.description || '').trim(),
        status: input.status === 'archived' ? current.status : (input.status || current.status),
        repository: repositoryFromInput(input),
        techStack: cleanList(input.techStack),
        tags: cleanList(input.tags),
        priority: input.priority || 'normal',
        updatedAt: new Date().toISOString(),
        notes: String(input.notes || '').trim()
      };
      return persist(next);
    },
    setArchived(id, archived) {
      requireRegistry();
      const next = clone(registry);
      const project = next.projects.find(item => item.id === id);
      if (!project) return { ok: false, error: 'Project not found.' };
      project.status = archived ? 'archived' : 'planned';
      project.updatedAt = new Date().toISOString();
      return persist(next);
    },
    importRegistry(payload) {
      const errors = validateRegistry(payload);
      if (errors.length) return { ok: false, error: errors.map(item => `${item.path}: ${item.message}`).join('\n') };
      const next = clone(payload);
      if (registry) next.revision = registry.revision + 1;
      next.updatedAt = new Date().toISOString();
      const result = saveRegistry(next);
      if (!result.ok) return result;
      registry = next;
      return { ok: true, registry: clone(registry) };
    },
    exportRegistry() {
      requireRegistry();
      return clone(registry);
    },
    summary() {
      const projects = registry?.projects || [];
      return {
        total: projects.length,
        active: projects.filter(item => item.status === 'active').length,
        planned: projects.filter(item => item.status === 'planned').length,
        archived: projects.filter(item => item.status === 'archived').length
      };
    }
  };
}

export { createEmptyRegistry };