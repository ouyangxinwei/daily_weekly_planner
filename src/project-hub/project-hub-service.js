import { createEmptyRegistry, exportRawStoredValue, loadRegistry, saveRegistry } from './project-hub-storage.js';
import { validateRegistry } from './project-hub-validation.js';

const clone = value => JSON.parse(JSON.stringify(value));
const splitList = value => [...new Set(String(value || '').split(/[，,]/).map(item => item.trim()).filter(Boolean))];

// code is a key of the page's text table, so the page can show the error in the current language.
const codedError = (code, message) => Object.assign(new Error(message), { code });

function repositoryFromInput(input) {
  if (input.repoMode === 'none') return null;
  let url;
  try { url = new URL(input.repoUrl); } catch { throw codedError('invalidRepo', '请输入有效的 GitHub 仓库 URL。'); }
  if (url.protocol !== 'https:' || url.hostname !== 'github.com') throw codedError('invalidRepo', '仓库地址必须使用 https://github.com/。');
  const parts = url.pathname.split('/').filter(Boolean);
  if (parts.length !== 2) throw codedError('invalidRepo', '仓库地址必须是 https://github.com/owner/repository。');
  const owner = parts[0], name = parts[1].replace(/\.git$/i, '');
  return {
    provider: 'github', mode: input.repoMode, owner, name,
    url: 'https://github.com/' + owner + '/' + name,
    defaultBranch: String(input.defaultBranch || 'main').trim() || 'main',
    visibility: input.visibility || 'unknown',
    projectPath: input.repoMode === 'monorepo' ? String(input.projectPath || '').trim() : ''
  };
}

export function nextProjectId(registry, type) {
  const app = type === 'app';
  const number = registry.numbering[app ? 'nextApp' : 'nextGame'];
  return (app ? 'ooooApp' : 'ooooGame') + String(number).padStart(2, '0');
}

export function createProjectHubService() {
  const loaded = loadRegistry();
  let registry = loaded.ok ? loaded.registry : null;

  function persist(next) {
    next.revision = registry.revision + 1;
    next.updatedAt = new Date().toISOString();
    const errors = validateRegistry(next);
    if (errors.length) return { ok: false, error: errors.map(item => item.path + ': ' + item.message).join('\n'), details: errors };
    const saved = saveRegistry(next);
    if (!saved.ok) return saved;
    registry = next;
    return { ok: true, registry: clone(registry) };
  }
  function requireRegistry() {
    if (!registry) throw codedError('noData', '项目注册表不可用，请先导入有效 JSON 备份恢复。');
  }

  return {
    loadResult: loaded,
    getRegistry: () => registry ? clone(registry) : null,
    initialize() {
      requireRegistry();
      if (!loaded.isNew) return { ok: true };
      return saveRegistry(registry);
    },
    // Adopts data saved by another tab. Returns false when it cannot be used; the current data is then kept.
    refresh() {
      const latest = loadRegistry();
      if (!latest.ok || latest.isNew) return false;
      registry = latest.registry;
      return true;
    },
    getNextId(type) { requireRegistry(); return nextProjectId(registry, type); },
    create(input) {
      requireRegistry();
      const next = clone(registry), type = input.type === 'game' ? 'game' : 'app';
      const id = nextProjectId(next, type), now = new Date().toISOString();
      next.projects.push({
        id, type, name: String(input.name || id).trim() || id,
        description: String(input.description || '').trim(), status: input.status || 'planned',
        repository: repositoryFromInput(input), techStack: splitList(input.techStack), tags: splitList(input.tags),
        priority: input.priority || 'normal', createdAt: now, updatedAt: now, notes: String(input.notes || '').trim()
      });
      next.numbering[type === 'app' ? 'nextApp' : 'nextGame'] += 1;
      return persist(next);
    },
    update(id, input) {
      requireRegistry();
      const next = clone(registry), project = next.projects.find(item => item.id === id);
      if (!project) return { ok: false, code: 'noProject', error: 'Project not found.' };
      Object.assign(project, {
        name: String(input.name || id).trim() || id,
        description: String(input.description || '').trim(),
        status: input.status || project.status,
        repository: repositoryFromInput(input), techStack: splitList(input.techStack),
        tags: splitList(input.tags), priority: input.priority || 'normal',
        updatedAt: new Date().toISOString(), notes: String(input.notes || '').trim()
      });
      return persist(next);
    },
    setStatus(id, status) {
      requireRegistry();
      const next = clone(registry), project = next.projects.find(item => item.id === id);
      if (!project) return { ok: false, code: 'noProject', error: 'Project not found.' };
      if (status !== 'archived' && !['planned', 'initialized', 'active', 'paused', 'completed'].includes(status)) return { ok: false, code: 'statusError', error: 'Invalid project status.' };
      project.status = status;
      project.updatedAt = new Date().toISOString();
      return persist(next);
    },
    importRegistry(payload) {
      const errors = validateRegistry(payload);
      if (errors.length) return { ok: false, error: errors.map(item => item.path + ': ' + item.message).join('\n'), details: errors };
      const next = clone(payload);
      next.revision = registry ? registry.revision + 1 : Math.max(1, payload.revision);
      // Numbers are never reused: an older backup must not move the counters back.
      if (registry) ['nextApp', 'nextGame'].forEach(key => { next.numbering[key] = Math.max(next.numbering[key], registry.numbering[key]); });
      next.updatedAt = new Date().toISOString();
      const saved = saveRegistry(next);
      if (!saved.ok) return saved;
      registry = next;
      return { ok: true, registry: clone(registry) };
    },
    exportRegistry() { requireRegistry(); return clone(registry); },
    exportRawStoredValue() { return exportRawStoredValue(); },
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
