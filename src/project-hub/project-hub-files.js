// Export, import and the copy that is saved before an import.
import { failureText, locatedErrors } from './project-hub-errors.js';
import { readRawValue } from './project-hub-storage.js';
import { t } from './project-hub-text.js';
import { validateRegistry } from './project-hub-validation.js';

function download(content, name, type) {
  const url = URL.createObjectURL(new Blob([content], { type: type + ';charset=utf-8' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
const downloadRegistry = (registry, name) => download(JSON.stringify(registry, null, 2) + '\n', name, 'application/json');

export const exportRegistry = service => downloadRegistry(service.getRegistry(), 'project-hub-registry.json');

// Unreadable stored data is saved as it is, so nothing is lost by the recovery.
function saveCopyBeforeImport(service) {
  const registry = service.getRegistry(), raw = readRawValue();
  if (registry) downloadRegistry(registry, 'project-hub-before-import.json');
  else if (raw !== null) download(raw, 'project-hub-before-recovery.txt', 'text/plain');
}

// Returns { ok, message }, or null when the user cancels. `message` is a function, so it can follow the language.
export async function importFile(service, file) {
  const problem = message => ({ ok: false, message });
  let payload;
  try { payload = JSON.parse(await file.text()); } catch { return problem(() => t('importReadError')); }
  const errors = validateRegistry(payload);
  if (errors.length) return problem(() => t('importInvalid') + locatedErrors(errors, 8).join(t('listSeparator')));
  if (!window.confirm(t('importConfirm'))) return null;
  saveCopyBeforeImport(service);
  const result = service.importRegistry(payload);
  return result.ok ? { ok: true, message: () => t('importDone') } : problem(() => failureText(result));
}
