// Creates, changes and imports projects. Knows nothing about the page.
// Every change returns { ok: true } or { ok: false, code, details }; `code` is a key of project-hub-text.js.
import { loadRegistry, saveRegistry } from './project-hub-storage.js';
import { parseGithubUrl, validateRegistry } from './project-hub-validation.js';

const NUMBERING = {
  app: { prefix: 'ooooApp', counter: 'nextApp' },
  game: { prefix: 'ooooGame', counter: 'nextGame' }
};
const trimmed = value => String(value || '').trim();
const splitList = value => [...new Set(String(value || '').split(/[，,]/).map(trimmed).filter(Boolean))];
const failed = (code, details = []) => ({ ok: false, code, details });

export function nextProjectId(registry, type) {
  const { prefix, counter } = NUMBERING[type];
  return prefix + String(registry.numbering[counter]).padStart(2, '0');
}

// `address` comes from parseGithubUrl(). An address with extra parts is stored in its short form.
function repositoryFrom(input, address) {
  const { owner, name } = address;
  return {
    provider: 'github', mode: input.repoMode, owner, name,
    url: 'https://github.com/' + owner + '/' + name,
    defaultBranch: trimmed(input.defaultBranch) || 'main',
    visibility: input.visibility || 'unknown',
    projectPath: input.repoMode === 'monorepo' ? trimmed(input.projectPath) : ''
  };
}

export function createProjectHubService() {
  const loadResult = loadRegistry();
  let registry = loadResult.registry; // null while the stored data cannot be read

  // Applies `edit` to a copy, checks the whole registry and saves it.
  // `edit` may return an error code to stop.
  function change(edit) {
    if (!registry) return failed('noData');
    const next = structuredClone(registry);
    const code = edit(next);
    if (code) return failed(code);
    next.revision = registry.revision + 1;
    next.updatedAt = new Date().toISOString();
    const details = validateRegistry(next);
    if (details.length) return failed('saveFailed', details);
    return store(next);
  }
  function store(next) {
    const saved = saveRegistry(next);
    if (saved.ok) registry = next;
    return saved;
  }

  // Writes what the user can fill in. Returns an error code when the repository address is wrong.
  function applyInput(project, input) {
    const address = input.repoMode === 'none' ? null : parseGithubUrl(input.repoUrl);
    if (input.repoMode !== 'none' && !address) return 'invalidRepo';
    Object.assign(project, {
      name: trimmed(input.name) || project.id,
      description: trimmed(input.description),
      status: input.status || project.status,
      repository: address && repositoryFrom(input, address),
      techStack: splitList(input.techStack),
      tags: splitList(input.tags),
      priority: input.priority || 'normal',
      notes: trimmed(input.notes)
    });
    return '';
  }

  return {
    loadResult,
    getRegistry: () => registry && structuredClone(registry),
    getProject: id => structuredClone(registry?.projects.find(project => project.id === id)),
    getNextId: type => nextProjectId(registry, type),

    // Stores the empty registry on the first visit.
    initialize: () => (loadResult.isNew ? saveRegistry(registry) : { ok: true }),

    // Adopts data saved by another tab. Returns false when it cannot be used; the current data is then kept.
    refresh() {
      const latest = loadRegistry();
      if (!latest.ok || latest.isNew) return false;
      registry = latest.registry;
      return true;
    },

    create: input => change(next => {
      const now = new Date().toISOString();
      const project = { id: nextProjectId(next, input.type), type: input.type, status: 'planned', createdAt: now, updatedAt: now };
      next.projects.push(project);
      next.numbering[NUMBERING[input.type].counter] += 1;
      return applyInput(project, input);
    }),

    update: (id, input) => change(next => {
      const project = next.projects.find(item => item.id === id);
      if (!project) return 'noProject';
      project.updatedAt = new Date().toISOString();
      return applyInput(project, input);
    }),

    setStatus: (id, status) => change(next => {
      const project = next.projects.find(item => item.id === id);
      if (!project) return 'noProject';
      Object.assign(project, { status, updatedAt: new Date().toISOString() });
      return '';
    }),

    // Replaces everything. Counters never move back, so an older backup cannot make numbers be used again.
    importRegistry(payload) {
      const details = validateRegistry(payload);
      if (details.length) return failed('importInvalid', details);
      const next = structuredClone(payload);
      next.revision = registry ? registry.revision + 1 : Math.max(1, payload.revision);
      next.updatedAt = new Date().toISOString();
      if (registry) {
        for (const { counter } of Object.values(NUMBERING)) {
          next.numbering[counter] = Math.max(next.numbering[counter], registry.numbering[counter]);
        }
      }
      return store(next);
    }
  };
}
