// Checks a whole registry against the JSON schema and the rules between projects.
// Returns [{ path, message }]; an empty list means the data can be used.
const ID_PATTERN = /^oooo(App|Game)(0[1-9]|[1-9][0-9]+)$/;
const COUNTERS = { app: 'nextApp', game: 'nextGame' };
const STATUSES = ['planned', 'initialized', 'active', 'paused', 'completed', 'archived'];
const PRIORITIES = ['low', 'normal', 'high'];
const ROOT_KEYS = ['schemaVersion', 'registryId', 'revision', 'updatedAt', 'numbering', 'projects'];
const PROJECT_KEYS = ['id', 'type', 'name', 'description', 'status', 'repository', 'techStack', 'tags', 'priority', 'createdAt', 'updatedAt', 'notes'];
const REPOSITORY_KEYS = ['provider', 'mode', 'owner', 'name', 'url', 'defaultBranch', 'visibility', 'projectPath'];

export const DIRECTORY_TAKEN = 'This directory is already assigned in the same repository.';

const isObject = value => value !== null && typeof value === 'object' && !Array.isArray(value);
const isDateTime = value => typeof value === 'string' && Number.isFinite(Date.parse(value));
const isFilled = value => typeof value === 'string' && value.trim() !== '';
const isText = (value, maxLength) => typeof value === 'string' && value.length <= maxLength;
const hasOnlyKeys = (value, allowed) => Object.keys(value).every(key => allowed.includes(key));
const sameName = (a, b) => String(a).toLowerCase() === String(b).toLowerCase();

// { owner, name } of https://github.com/owner/repository, or null for any other address.
export function parseGithubUrl(value) {
  let url;
  try { url = new URL(value); } catch { return null; }
  const parts = url.pathname.split('/').filter(Boolean);
  if (url.protocol !== 'https:' || url.hostname !== 'github.com' || parts.length !== 2) return null;
  return { owner: parts[0], name: parts[1].replace(/\.git$/i, '') };
}

function isSafeRelativePath(path) {
  return isFilled(path) && !path.startsWith('/') && !path.includes('\\')
    && path.split('/').every(part => part && part !== '.' && part !== '..');
}

function checkRoot(registry, add) {
  if (!hasOnlyKeys(registry, ROOT_KEYS)) add('$', 'Registry contains unsupported fields.');
  if (registry.schemaVersion !== '1.0.0') add('schemaVersion', 'Unsupported schema version.');
  if (registry.registryId !== 'personal-project-hub') add('registryId', 'Invalid registry ID.');
  if (!Number.isInteger(registry.revision) || registry.revision < 0) add('revision', 'Revision must be a non-negative integer.');
  if (!isDateTime(registry.updatedAt)) add('updatedAt', 'A valid date-time is required.');

  const { numbering } = registry;
  if (!isObject(numbering)) return add('numbering', 'Numbering counters are required.');
  if (!hasOnlyKeys(numbering, Object.values(COUNTERS))) add('numbering', 'Unsupported numbering fields.');
  for (const counter of Object.values(COUNTERS)) {
    if (!Number.isInteger(numbering[counter]) || numbering[counter] < 1) add('numbering.' + counter, 'Counter must be a positive integer.');
  }
}

function checkId(project, base, seen, add) {
  const match = typeof project.id === 'string' ? ID_PATTERN.exec(project.id) : null;
  if (!match) return add(base + '.id', 'ID must match ooooApp01 or ooooGame01 and cannot use 00.');
  if (seen.ids.has(project.id)) add(base + '.id', 'Duplicate project ID.');
  seen.ids.add(project.id);
  const type = match[1].toLowerCase();
  seen.highestNumber[type] = Math.max(seen.highestNumber[type], Number(match[2]));
  if (project.type !== type) add(base + '.type', 'ID prefix and project type do not match.');
}

function checkRepository(repository, base, seen, add) {
  if (!isObject(repository)) return add(base, 'Repository must be null or an object.');
  const { mode, owner, name, projectPath } = repository;
  if (!hasOnlyKeys(repository, REPOSITORY_KEYS)) add(base, 'Unsupported repository fields.');
  if (repository.provider !== 'github') add(base + '.provider', 'Only GitHub is supported.');
  if (!['standalone', 'monorepo'].includes(mode)) add(base + '.mode', 'Invalid repository mode.');
  if (!isFilled(owner)) add(base + '.owner', 'Repository owner is required.');
  if (!isFilled(name)) add(base + '.name', 'Repository name is required.');

  const address = parseGithubUrl(repository.url);
  if (!address) add(base + '.url', 'Use https://github.com/owner/repository.');
  else if (!sameName(address.owner, owner) || !sameName(address.name, name)) add(base + '.url', 'URL owner/name must match repository owner/name fields.');

  if (!isFilled(repository.defaultBranch)) add(base + '.defaultBranch', 'Default branch is required.');
  if (!['public', 'private', 'unknown'].includes(repository.visibility)) add(base + '.visibility', 'Invalid visibility.');
  if (mode === 'standalone' && projectPath !== '') add(base + '.projectPath', 'Standalone repositories must have an empty projectPath.');
  if (mode !== 'monorepo') return;
  if (!isSafeRelativePath(projectPath)) return add(base + '.projectPath', 'Monorepo path must be a safe relative path.');
  const directory = (owner + '/' + name + '::' + projectPath).toLowerCase();
  if (seen.directories.has(directory)) add(base + '.projectPath', DIRECTORY_TAKEN);
  seen.directories.add(directory);
}

function checkProject(project, base, seen, add) {
  if (!isObject(project)) return add(base, 'Project must be an object.');
  if (!hasOnlyKeys(project, PROJECT_KEYS)) add(base, 'Unsupported project fields; nested project collections are not supported.');
  checkId(project, base, seen, add);
  if (!Object.keys(COUNTERS).includes(project.type)) add(base + '.type', 'Type must be app or game.');
  if (!isFilled(project.name) || !isText(project.name, 120)) add(base + '.name', 'Name is required and limited to 120 characters.');
  if (!isText(project.description, 2000)) add(base + '.description', 'Description must be a string up to 2000 characters.');
  if (!STATUSES.includes(project.status)) add(base + '.status', 'Invalid project status.');
  if (!PRIORITIES.includes(project.priority)) add(base + '.priority', 'Invalid priority.');
  for (const key of ['techStack', 'tags']) {
    const list = project[key];
    if (!Array.isArray(list) || !list.every(isFilled)) add(base + '.' + key, key + ' must contain non-empty strings.');
    else if (new Set(list).size !== list.length) add(base + '.' + key, key + ' must not contain duplicates.');
  }
  if (!isText(project.notes, 10000)) add(base + '.notes', 'Notes must be a string up to 10000 characters.');

  const { createdAt, updatedAt } = project;
  if (!isDateTime(createdAt)) add(base + '.createdAt', 'A valid creation date-time is required.');
  if (!isDateTime(updatedAt)) add(base + '.updatedAt', 'A valid update date-time is required.');
  if (isDateTime(createdAt) && isDateTime(updatedAt) && Date.parse(createdAt) > Date.parse(updatedAt)) add(base, 'createdAt cannot be later than updatedAt.');
  if (project.repository !== null) checkRepository(project.repository, base + '.repository', seen, add);
}

export function validateRegistry(registry) {
  const errors = [];
  const add = (path, message) => { errors.push({ path, message }); };
  if (!isObject(registry)) {
    add('$', 'Registry must be a JSON object.');
    return errors;
  }
  checkRoot(registry, add);
  if (!Array.isArray(registry.projects)) {
    add('projects', 'Projects must be an array.');
    return errors;
  }
  const seen = { ids: new Set(), directories: new Set(), highestNumber: { app: 0, game: 0 } };
  registry.projects.forEach((project, index) => checkProject(project, 'projects[' + index + ']', seen, add));

  // Numbers are never reused, so each counter must be above every registered number.
  for (const [type, counter] of Object.entries(COUNTERS)) {
    const next = registry.numbering?.[counter];
    if (Number.isInteger(next) && next <= seen.highestNumber[type]) {
      add('numbering.' + counter, 'Next ' + type.toUpperCase() + ' number must exceed every registered ' + type.toUpperCase() + ' ID.');
    }
  }
  return errors;
}
