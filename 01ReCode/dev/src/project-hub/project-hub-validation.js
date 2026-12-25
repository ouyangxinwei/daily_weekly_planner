const ID_PATTERN = /^oooo(App|Game)([0-9]{2,})$/;
const STATUSES = new Set(['planned', 'initialized', 'active', 'paused', 'completed', 'archived']);
const PRIORITIES = new Set(['low', 'normal', 'high']);

const isObject = value => value !== null && typeof value === 'object' && !Array.isArray(value);
const isDateTime = value => typeof value === 'string' && Number.isFinite(Date.parse(value));

export function validateRegistry(registry) {
  const errors = [];
  const add = (path, message) => errors.push({ path, message });
  if (!isObject(registry)) return [{ path: ' !== '1.0.0') add('schemaVersion', 'Unsupported schema version.');
  if (registry.registryId !== 'personal-project-hub') add('registryId', 'Invalid registry ID.');
  if (!Number.isInteger(registry.revision) || registry.revision < 0) add('revision', 'Revision must be a non-negative integer.');
  if (!isDateTime(registry.updatedAt)) add('updatedAt', 'A valid date-time is required.');

  const numbering = registry.numbering;
  if (!isObject(numbering)) {
    add('numbering', 'Numbering counters are required.');
  } else {
    checkKeys(numbering, ['nextApp','nextGame'], 'numbering', add);
    for (const key of ['nextApp', 'nextGame']) {
      if (!Number.isInteger(numbering[key]) || numbering[key] < 1) add(`numbering.${key}`, 'Counter must be a positive integer.');
    }
  }

  if (!Array.isArray(registry.projects)) {
    add('projects', 'Projects must be an array.');
    return errors;
  }

  const ids = new Set();
  const projectPaths = new Set();
  let maxApp = 0;
  let maxGame = 0;

  registry.projects.forEach((project, index) => {
    const base = `projects[${index}]`;
    if (!isObject(project)) {
      add(base, 'Project must be an object.');
      return;
    }
    checkKeys(project, ['id','type','name','description','status','repository','techStack','tags','priority','createdAt','updatedAt','notes'], base, add);
    const match = typeof project.id === 'string' ? ID_PATTERN.exec(project.id) : null;
    if (!match) add(`${base}.id`, 'ID must match ooooAppNN or ooooGameNN.');
    else {
      if (ids.has(project.id)) add(`${base}.id`, 'Duplicate project ID.');
      ids.add(project.id);
      const number = Number(match[2]);
      if (number < 1 || match[2] !== String(number).padStart(2, '0')) add(`${base}.id`, 'Project number must be canonical, start at 01, and use at least two digits.');
      if (match[1] === 'App') {
        maxApp = Math.max(maxApp, number);
        if (project.type !== 'app') add(`${base}.type`, 'ID prefix and project type do not match.');
      } else {
        maxGame = Math.max(maxGame, number);
        if (project.type !== 'game') add(`${base}.type`, 'ID prefix and project type do not match.');
      }
    }
    if (!['app', 'game'].includes(project.type)) add(`${base}.type`, 'Type must be app or game.');
    if (typeof project.name !== 'string' || !project.name.trim() || project.name.length > 120) add(`${base}.name`, 'Name is required and must be at most 120 characters.');
    if (typeof project.description !== 'string' || project.description.length > 2000) add(`${base}.description`, 'Description must be a string up to 2000 characters.');
    if (!STATUSES.has(project.status)) add(`${base}.status`, 'Invalid project status.');
    if (!PRIORITIES.has(project.priority)) add(`${base}.priority`, 'Invalid priority.');
    if (!Array.isArray(project.techStack) || project.techStack.some(x => typeof x !== 'string' || !x.trim() || x.length > 60) || (Array.isArray(project.techStack) && new Set(project.techStack).size !== project.techStack.length)) add(`${base}.techStack`, 'Tech stack must contain unique non-empty strings up to 60 characters.');
    if (!Array.isArray(project.tags) || project.tags.some(x => typeof x !== 'string' || !x.trim() || x.length > 40) || (Array.isArray(project.tags) && new Set(project.tags).size !== project.tags.length)) add(`${base}.tags`, 'Tags must contain unique non-empty strings up to 40 characters.');
    if (typeof project.notes !== 'string' || project.notes.length > 10000) add(`${base}.notes`, 'Notes must be a string up to 10000 characters.');
    if (!isDateTime(project.createdAt)) add(`${base}.createdAt`, 'A valid creation date-time is required.');
    if (!isDateTime(project.updatedAt)) add(`${base}.updatedAt`, 'A valid update date-time is required.');
    if (isDateTime(project.createdAt) && isDateTime(project.updatedAt) && Date.parse(project.createdAt) > Date.parse(project.updatedAt)) {
      add(base, 'createdAt cannot be later than updatedAt.');
    }

    if (project.repository !== null) {
      const repo = project.repository;
      if (!isObject(repo)) {
        add(`${base}.repository`, 'Repository must be null or an object.');
      } else {
        checkKeys(repo, ['provider','mode','owner','name','url','defaultBranch','visibility','projectPath'], `${base}.repository`, add);
        if (repo.provider !== 'github') add(`${base}.repository.provider`, 'Only GitHub is supported.');
        if (!['standalone', 'monorepo'].includes(repo.mode)) add(`${base}.repository.mode`, 'Invalid repository mode.');
        if (typeof repo.owner !== 'string' || !repo.owner.trim()) add(`${base}.repository.owner`, 'Repository owner is required.');
        if (typeof repo.name !== 'string' || !repo.name.trim()) add(`${base}.repository.name`, 'Repository name is required.');
        let parsed;
        try { parsed = new URL(repo.url); } catch { /* reported below */ }
        if (!parsed || parsed.protocol !== 'https:' || parsed.hostname !== 'github.com' || parsed.pathname.split('/').filter(Boolean).length !== 2) {
          add(`${base}.repository.url`, 'A valid https://github.com/owner/repository URL is required.');
        } else {
          const urlParts = parsed.pathname.split('/').filter(Boolean);
          if (urlParts[0] !== repo.owner || urlParts[1]?.replace(/\\.git$/i, '') !== repo.name) {
            add(`${base}.repository`, 'Repository owner/name must match the URL.');
          }
        }
        if (typeof repo.defaultBranch !== 'string' || !repo.defaultBranch.trim()) add(`${base}.repository.defaultBranch`, 'Default branch is required.');
        if (!['public', 'private', 'unknown'].includes(repo.visibility)) add(`${base}.repository.visibility`, 'Invalid repository visibility.');
        if (repo.mode === 'standalone' && repo.projectPath !== '') add(`${base}.repository.projectPath`, 'Standalone repositories must have an empty projectPath.');
        if (repo.mode === 'monorepo') {
          const path = repo.projectPath;
          if (typeof path !== 'string' || !path.trim() || path.startsWith('/') || path.split('/').some(part => part === '..' || part === '.' || !part)) {
            add(`${base}.repository.projectPath`, 'Monorepo projectPath must be a safe relative path.');
          } else {
            const key = `${String(repo.url).replace(/\/$/, '').toLowerCase()}::${path.toLowerCase()}`;
            if (projectPaths.has(key)) add(`${base}.repository.projectPath`, 'This project directory is already assigned in the same repository.');
            projectPaths.add(key);
          }
        }
      }
    }
  });

  if (isObject(numbering)) {
    if (Number.isInteger(numbering.nextApp) && numbering.nextApp <= maxApp) add('numbering.nextApp', 'Next APP number must exceed all registered APP IDs.');
    if (Number.isInteger(numbering.nextGame) && numbering.nextGame <= maxGame) add('numbering.nextGame', 'Next GAME number must exceed all registered GAME IDs.');
  }
  return errors;
}

export function isValidRegistry(registry) {
  return validateRegistry(registry).length === 0;
}, message: 'Registry must be an object.' }];
  checkKeys(registry, ['schemaVersion','registryId','revision','updatedAt','numbering','projects'], ' !== '1.0.0') add('schemaVersion', 'Unsupported schema version.');
  if (registry.registryId !== 'personal-project-hub') add('registryId', 'Invalid registry ID.');
  if (!Number.isInteger(registry.revision) || registry.revision < 0) add('revision', 'Revision must be a non-negative integer.');
  if (!isDateTime(registry.updatedAt)) add('updatedAt', 'A valid date-time is required.');

  const numbering = registry.numbering;
  if (!isObject(numbering)) {
    add('numbering', 'Numbering counters are required.');
  } else {
    for (const key of ['nextApp', 'nextGame']) {
      if (!Number.isInteger(numbering[key]) || numbering[key] < 1) add(`numbering.${key}`, 'Counter must be a positive integer.');
    }
  }

  if (!Array.isArray(registry.projects)) {
    add('projects', 'Projects must be an array.');
    return errors;
  }

  const ids = new Set();
  const projectPaths = new Set();
  let maxApp = 0;
  let maxGame = 0;

  registry.projects.forEach((project, index) => {
    const base = `projects[${index}]`;
    if (!isObject(project)) {
      add(base, 'Project must be an object.');
      return;
    }
    const match = typeof project.id === 'string' ? ID_PATTERN.exec(project.id) : null;
    if (!match) add(`${base}.id`, 'ID must match ooooAppNN or ooooGameNN.');
    else {
      if (ids.has(project.id)) add(`${base}.id`, 'Duplicate project ID.');
      ids.add(project.id);
      const number = Number(match[2]);
      if (match[1] === 'App') {
        maxApp = Math.max(maxApp, number);
        if (project.type !== 'app') add(`${base}.type`, 'ID prefix and project type do not match.');
      } else {
        maxGame = Math.max(maxGame, number);
        if (project.type !== 'game') add(`${base}.type`, 'ID prefix and project type do not match.');
      }
    }
    if (!['app', 'game'].includes(project.type)) add(`${base}.type`, 'Type must be app or game.');
    if (typeof project.name !== 'string' || !project.name.trim() || project.name.length > 120) add(`${base}.name`, 'Name is required and must be at most 120 characters.');
    if (typeof project.description !== 'string' || project.description.length > 2000) add(`${base}.description`, 'Description must be a string up to 2000 characters.');
    if (!STATUSES.has(project.status)) add(`${base}.status`, 'Invalid project status.');
    if (!PRIORITIES.has(project.priority)) add(`${base}.priority`, 'Invalid priority.');
    if (!Array.isArray(project.techStack) || project.techStack.some(x => typeof x !== 'string' || !x.trim())) add(`${base}.techStack`, 'Tech stack must be an array of non-empty strings.');
    if (!Array.isArray(project.tags) || project.tags.some(x => typeof x !== 'string' || !x.trim())) add(`${base}.tags`, 'Tags must be an array of non-empty strings.');
    if (typeof project.notes !== 'string' || project.notes.length > 10000) add(`${base}.notes`, 'Notes must be a string up to 10000 characters.');
    if (!isDateTime(project.createdAt)) add(`${base}.createdAt`, 'A valid creation date-time is required.');
    if (!isDateTime(project.updatedAt)) add(`${base}.updatedAt`, 'A valid update date-time is required.');
    if (isDateTime(project.createdAt) && isDateTime(project.updatedAt) && Date.parse(project.createdAt) > Date.parse(project.updatedAt)) {
      add(base, 'createdAt cannot be later than updatedAt.');
    }

    if (project.repository !== null) {
      const repo = project.repository;
      if (!isObject(repo)) {
        add(`${base}.repository`, 'Repository must be null or an object.');
      } else {
        if (repo.provider !== 'github') add(`${base}.repository.provider`, 'Only GitHub is supported.');
        if (!['standalone', 'monorepo'].includes(repo.mode)) add(`${base}.repository.mode`, 'Invalid repository mode.');
        if (typeof repo.owner !== 'string' || !repo.owner.trim()) add(`${base}.repository.owner`, 'Repository owner is required.');
        if (typeof repo.name !== 'string' || !repo.name.trim()) add(`${base}.repository.name`, 'Repository name is required.');
        let parsed;
        try { parsed = new URL(repo.url); } catch { /* reported below */ }
        if (!parsed || parsed.protocol !== 'https:' || parsed.hostname !== 'github.com' || parsed.pathname.split('/').filter(Boolean).length < 2) {
          add(`${base}.repository.url`, 'A valid https://github.com/owner/repository URL is required.');
        }
        if (typeof repo.defaultBranch !== 'string' || !repo.defaultBranch.trim()) add(`${base}.repository.defaultBranch`, 'Default branch is required.');
        if (!['public', 'private', 'unknown'].includes(repo.visibility)) add(`${base}.repository.visibility`, 'Invalid repository visibility.');
        if (repo.mode === 'standalone' && repo.projectPath !== '') add(`${base}.repository.projectPath`, 'Standalone repositories must have an empty projectPath.');
        if (repo.mode === 'monorepo') {
          const path = repo.projectPath;
          if (typeof path !== 'string' || !path.trim() || path.startsWith('/') || path.split('/').some(part => part === '..' || !part)) {
            add(`${base}.repository.projectPath`, 'Monorepo projectPath must be a safe relative path.');
          } else {
            const key = `${String(repo.url).replace(/\/$/, '').toLowerCase()}::${path.toLowerCase()}`;
            if (projectPaths.has(key)) add(`${base}.repository.projectPath`, 'This project directory is already assigned in the same repository.');
            projectPaths.add(key);
          }
        }
      }
    }
  });

  if (isObject(numbering)) {
    if (Number.isInteger(numbering.nextApp) && numbering.nextApp <= maxApp) add('numbering.nextApp', 'Next APP number must exceed all registered APP IDs.');
    if (Number.isInteger(numbering.nextGame) && numbering.nextGame <= maxGame) add('numbering.nextGame', 'Next GAME number must exceed all registered GAME IDs.');
  }
  return errors;
}

export function isValidRegistry(registry) {
  return validateRegistry(registry).length === 0;
}, add);

  if (registry.schemaVersion !== '1.0.0') add('schemaVersion', 'Unsupported schema version.');
  if (registry.registryId !== 'personal-project-hub') add('registryId', 'Invalid registry ID.');
  if (!Number.isInteger(registry.revision) || registry.revision < 0) add('revision', 'Revision must be a non-negative integer.');
  if (!isDateTime(registry.updatedAt)) add('updatedAt', 'A valid date-time is required.');

  const numbering = registry.numbering;
  if (!isObject(numbering)) {
    add('numbering', 'Numbering counters are required.');
  } else {
    for (const key of ['nextApp', 'nextGame']) {
      if (!Number.isInteger(numbering[key]) || numbering[key] < 1) add(`numbering.${key}`, 'Counter must be a positive integer.');
    }
  }

  if (!Array.isArray(registry.projects)) {
    add('projects', 'Projects must be an array.');
    return errors;
  }

  const ids = new Set();
  const projectPaths = new Set();
  let maxApp = 0;
  let maxGame = 0;

  registry.projects.forEach((project, index) => {
    const base = `projects[${index}]`;
    if (!isObject(project)) {
      add(base, 'Project must be an object.');
      return;
    }
    const match = typeof project.id === 'string' ? ID_PATTERN.exec(project.id) : null;
    if (!match) add(`${base}.id`, 'ID must match ooooAppNN or ooooGameNN.');
    else {
      if (ids.has(project.id)) add(`${base}.id`, 'Duplicate project ID.');
      ids.add(project.id);
      const number = Number(match[2]);
      if (match[1] === 'App') {
        maxApp = Math.max(maxApp, number);
        if (project.type !== 'app') add(`${base}.type`, 'ID prefix and project type do not match.');
      } else {
        maxGame = Math.max(maxGame, number);
        if (project.type !== 'game') add(`${base}.type`, 'ID prefix and project type do not match.');
      }
    }
    if (!['app', 'game'].includes(project.type)) add(`${base}.type`, 'Type must be app or game.');
    if (typeof project.name !== 'string' || !project.name.trim() || project.name.length > 120) add(`${base}.name`, 'Name is required and must be at most 120 characters.');
    if (typeof project.description !== 'string' || project.description.length > 2000) add(`${base}.description`, 'Description must be a string up to 2000 characters.');
    if (!STATUSES.has(project.status)) add(`${base}.status`, 'Invalid project status.');
    if (!PRIORITIES.has(project.priority)) add(`${base}.priority`, 'Invalid priority.');
    if (!Array.isArray(project.techStack) || project.techStack.some(x => typeof x !== 'string' || !x.trim())) add(`${base}.techStack`, 'Tech stack must be an array of non-empty strings.');
    if (!Array.isArray(project.tags) || project.tags.some(x => typeof x !== 'string' || !x.trim())) add(`${base}.tags`, 'Tags must be an array of non-empty strings.');
    if (typeof project.notes !== 'string' || project.notes.length > 10000) add(`${base}.notes`, 'Notes must be a string up to 10000 characters.');
    if (!isDateTime(project.createdAt)) add(`${base}.createdAt`, 'A valid creation date-time is required.');
    if (!isDateTime(project.updatedAt)) add(`${base}.updatedAt`, 'A valid update date-time is required.');
    if (isDateTime(project.createdAt) && isDateTime(project.updatedAt) && Date.parse(project.createdAt) > Date.parse(project.updatedAt)) {
      add(base, 'createdAt cannot be later than updatedAt.');
    }

    if (project.repository !== null) {
      const repo = project.repository;
      if (!isObject(repo)) {
        add(`${base}.repository`, 'Repository must be null or an object.');
      } else {
        if (repo.provider !== 'github') add(`${base}.repository.provider`, 'Only GitHub is supported.');
        if (!['standalone', 'monorepo'].includes(repo.mode)) add(`${base}.repository.mode`, 'Invalid repository mode.');
        if (typeof repo.owner !== 'string' || !repo.owner.trim()) add(`${base}.repository.owner`, 'Repository owner is required.');
        if (typeof repo.name !== 'string' || !repo.name.trim()) add(`${base}.repository.name`, 'Repository name is required.');
        let parsed;
        try { parsed = new URL(repo.url); } catch { /* reported below */ }
        if (!parsed || parsed.protocol !== 'https:' || parsed.hostname !== 'github.com' || parsed.pathname.split('/').filter(Boolean).length < 2) {
          add(`${base}.repository.url`, 'A valid https://github.com/owner/repository URL is required.');
        }
        if (typeof repo.defaultBranch !== 'string' || !repo.defaultBranch.trim()) add(`${base}.repository.defaultBranch`, 'Default branch is required.');
        if (!['public', 'private', 'unknown'].includes(repo.visibility)) add(`${base}.repository.visibility`, 'Invalid repository visibility.');
        if (repo.mode === 'standalone' && repo.projectPath !== '') add(`${base}.repository.projectPath`, 'Standalone repositories must have an empty projectPath.');
        if (repo.mode === 'monorepo') {
          const path = repo.projectPath;
          if (typeof path !== 'string' || !path.trim() || path.startsWith('/') || path.split('/').some(part => part === '..' || !part)) {
            add(`${base}.repository.projectPath`, 'Monorepo projectPath must be a safe relative path.');
          } else {
            const key = `${String(repo.url).replace(/\/$/, '').toLowerCase()}::${path.toLowerCase()}`;
            if (projectPaths.has(key)) add(`${base}.repository.projectPath`, 'This project directory is already assigned in the same repository.');
            projectPaths.add(key);
          }
        }
      }
    }
  });

  if (isObject(numbering)) {
    if (Number.isInteger(numbering.nextApp) && numbering.nextApp <= maxApp) add('numbering.nextApp', 'Next APP number must exceed all registered APP IDs.');
    if (Number.isInteger(numbering.nextGame) && numbering.nextGame <= maxGame) add('numbering.nextGame', 'Next GAME number must exceed all registered GAME IDs.');
  }
  return errors;
}

export function isValidRegistry(registry) {
  return validateRegistry(registry).length === 0;
}