const ID_PATTERN = /^oooo(App|Game)(0[1-9]|[1-9][0-9]+)$/;
const STATUSES = new Set(['planned', 'initialized', 'active', 'paused', 'completed', 'archived']);
const PRIORITIES = new Set(['low', 'normal', 'high']);
const ROOT_KEYS = ['schemaVersion', 'registryId', 'revision', 'updatedAt', 'numbering', 'projects'];
const PROJECT_KEYS = ['id', 'type', 'name', 'description', 'status', 'repository', 'techStack', 'tags', 'priority', 'createdAt', 'updatedAt', 'notes'];
const REPO_KEYS = ['provider', 'mode', 'owner', 'name', 'url', 'defaultBranch', 'visibility', 'projectPath'];
const isObject = value => value !== null && typeof value === 'object' && !Array.isArray(value);
const isDateTime = value => typeof value === 'string' && Number.isFinite(Date.parse(value));
const hasOnlyKeys = (value, allowed) => Object.keys(value).every(key => allowed.includes(key));

export function validateRegistry(registry) {
  const errors = [];
  const add = (path, message) => errors.push({ path, message });
  if (!isObject(registry)) return [{ path: '$', message: 'Registry must be a JSON object.' }];
  if (!hasOnlyKeys(registry, ROOT_KEYS)) add('$', 'Registry contains unsupported fields.');
  if (registry.schemaVersion !== '1.0.0') add('schemaVersion', 'Unsupported schema version.');
  if (registry.registryId !== 'personal-project-hub') add('registryId', 'Invalid registry ID.');
  if (!Number.isInteger(registry.revision) || registry.revision < 0) add('revision', 'Revision must be a non-negative integer.');
  if (!isDateTime(registry.updatedAt)) add('updatedAt', 'A valid date-time is required.');

  const numbering = registry.numbering;
  if (!isObject(numbering)) add('numbering', 'Numbering counters are required.');
  else {
    if (!hasOnlyKeys(numbering, ['nextApp', 'nextGame'])) add('numbering', 'Unsupported numbering fields.');
    ['nextApp', 'nextGame'].forEach(key => {
      if (!Number.isInteger(numbering[key]) || numbering[key] < 1) add('numbering.' + key, 'Counter must be a positive integer.');
    });
  }
  if (!Array.isArray(registry.projects)) {
    add('projects', 'Projects must be an array.');
    return errors;
  }

  const ids = new Set(), paths = new Set();
  let maxApp = 0, maxGame = 0;
  registry.projects.forEach((project, index) => {
    const base = 'projects[' + index + ']';
    if (!isObject(project)) { add(base, 'Project must be an object.'); return; }
    if (!hasOnlyKeys(project, PROJECT_KEYS)) add(base, 'Unsupported project fields; nested project collections are not supported.');
    const match = typeof project.id === 'string' ? ID_PATTERN.exec(project.id) : null;
    if (!match) add(base + '.id', 'ID must match ooooApp01 or ooooGame01 and cannot use 00.');
    else {
      if (ids.has(project.id)) add(base + '.id', 'Duplicate project ID.');
      ids.add(project.id);
      const number = Number(project.id.slice(match[1] === 'App' ? 7 : 8));
      if (match[1] === 'App') {
        maxApp = Math.max(maxApp, number);
        if (project.type !== 'app') add(base + '.type', 'ID prefix and project type do not match.');
      } else {
        maxGame = Math.max(maxGame, number);
        if (project.type !== 'game') add(base + '.type', 'ID prefix and project type do not match.');
      }
    }
    if (!['app', 'game'].includes(project.type)) add(base + '.type', 'Type must be app or game.');
    if (typeof project.name !== 'string' || !project.name.trim() || project.name.length > 120) add(base + '.name', 'Name is required and limited to 120 characters.');
    if (typeof project.description !== 'string' || project.description.length > 2000) add(base + '.description', 'Description must be a string up to 2000 characters.');
    if (!STATUSES.has(project.status)) add(base + '.status', 'Invalid project status.');
    if (!PRIORITIES.has(project.priority)) add(base + '.priority', 'Invalid priority.');
    ['techStack', 'tags'].forEach(key => {
      if (!Array.isArray(project[key]) || project[key].some(item => typeof item !== 'string' || !item.trim())) add(base + '.' + key, key + ' must contain non-empty strings.');
      else if (new Set(project[key]).size !== project[key].length) add(base + '.' + key, key + ' must not contain duplicates.');
    });
    if (typeof project.notes !== 'string' || project.notes.length > 10000) add(base + '.notes', 'Notes must be a string up to 10000 characters.');
    if (!isDateTime(project.createdAt)) add(base + '.createdAt', 'A valid creation date-time is required.');
    if (!isDateTime(project.updatedAt)) add(base + '.updatedAt', 'A valid update date-time is required.');
    if (isDateTime(project.createdAt) && isDateTime(project.updatedAt) && Date.parse(project.createdAt) > Date.parse(project.updatedAt)) add(base, 'createdAt cannot be later than updatedAt.');

    if (project.repository !== null) {
      const repo = project.repository;
      if (!isObject(repo)) add(base + '.repository', 'Repository must be null or an object.');
      else {
        if (!hasOnlyKeys(repo, REPO_KEYS)) add(base + '.repository', 'Unsupported repository fields.');
        if (repo.provider !== 'github') add(base + '.repository.provider', 'Only GitHub is supported.');
        if (!['standalone', 'monorepo'].includes(repo.mode)) add(base + '.repository.mode', 'Invalid repository mode.');
        if (typeof repo.owner !== 'string' || !repo.owner.trim()) add(base + '.repository.owner', 'Repository owner is required.');
        if (typeof repo.name !== 'string' || !repo.name.trim()) add(base + '.repository.name', 'Repository name is required.');
        let parsed = null, segments = [];
        try { parsed = new URL(repo.url); segments = parsed.pathname.split('/').filter(Boolean); } catch {}
        if (!parsed || parsed.protocol !== 'https:' || parsed.hostname !== 'github.com' || segments.length !== 2) add(base + '.repository.url', 'Use https://github.com/owner/repository.');
        else {
          const urlOwner = segments[0], urlName = segments[1].replace(/\.git$/i, '');
          if (urlOwner.toLowerCase() !== String(repo.owner).toLowerCase() || urlName.toLowerCase() !== String(repo.name).toLowerCase()) add(base + '.repository.url', 'URL owner/name must match repository owner/name fields.');
        }
        if (typeof repo.defaultBranch !== 'string' || !repo.defaultBranch.trim()) add(base + '.repository.defaultBranch', 'Default branch is required.');
        if (!['public', 'private', 'unknown'].includes(repo.visibility)) add(base + '.repository.visibility', 'Invalid visibility.');
        if (repo.mode === 'standalone' && repo.projectPath !== '') add(base + '.repository.projectPath', 'Standalone repositories must have an empty projectPath.');
        if (repo.mode === 'monorepo') {
          const path = repo.projectPath;
          if (typeof path !== 'string' || !path.trim() || path.startsWith('/') || path.includes('\\') || path.split('/').some(part => !part || part === '.' || part === '..')) add(base + '.repository.projectPath', 'Monorepo path must be a safe relative path.');
          else {
            const key = String(repo.owner).toLowerCase() + '/' + String(repo.name).toLowerCase() + '::' + path.toLowerCase();
            if (paths.has(key)) add(base + '.repository.projectPath', 'This directory is already assigned in the same repository.');
            paths.add(key);
          }
        }
      }
    }
  });
  if (isObject(numbering)) {
    if (Number.isInteger(numbering.nextApp) && numbering.nextApp <= maxApp) add('numbering.nextApp', 'Next APP number must exceed every registered APP ID.');
    if (Number.isInteger(numbering.nextGame) && numbering.nextGame <= maxGame) add('numbering.nextGame', 'Next GAME number must exceed every registered GAME ID.');
  }
  return errors;
}
