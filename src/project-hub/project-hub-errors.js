// Turns errors of the service and the validation into texts.
import { t } from './project-hub-text.js';
import { DIRECTORY_TAKEN } from './project-hub-validation.js';

// Fields the user can fill in. Other errors only occur in damaged files and stay in English.
const FIELD_TEXTS = {
  name: 'nameInvalid', description: 'descriptionInvalid', notes: 'notesInvalid',
  'repository.url': 'invalidRepo', 'repository.projectPath': 'pathInvalid'
};

function fieldText({ path, message }) {
  if (message === DIRECTORY_TAKEN) return t('repositoryConflict');
  const key = FIELD_TEXTS[path.replace(/^projects\[\d+\]\./, '')];
  return key ? t(key) : '';
}

export function failureText({ code, details = [] }) {
  if (!details.length) return t(code);
  return [...new Set(details.map(item => fieldText(item) || item.path + ': ' + item.message))].join('\n');
}

// Errors in a file or in stored data also say where they are.
export const locatedErrors = (details, limit) =>
  details.slice(0, limit).map(item => item.path + ': ' + (fieldText(item) || item.message));
