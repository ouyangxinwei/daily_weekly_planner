// The window for a new or existing project.
import { failureText } from './project-hub-errors.js';
import { t } from './project-hub-text.js';

const $ = id => document.getElementById(id);
const showError = text => { $('ph-form-error').textContent = text; };

/**
 * onSaved:  called after a project has been saved.
 * onClosed: called whenever the window closes; true means another tab left data that cannot be used.
 */
export function createEditor(service, { onSaved, onClosed }) {
  const dialog = $('ph-dialog');
  let editing = null;         // project as it was when the window opened; null for a new one
  let dataUnavailable = false;

  function showRepositoryFields() {
    const mode = $('ph-repo-mode').value;
    $('ph-repo-fields').hidden = mode === 'none';
    $('ph-path-wrap').hidden = mode !== 'monorepo';
  }

  // The name follows the number until the user types another name.
  function showNextId() {
    const id = service.getNextId($('ph-type').value);
    const name = $('ph-name').value;
    if (!name.trim() || name === $('ph-id').value) $('ph-name').value = id;
    $('ph-id').value = id;
  }

  function fill(project) {
    const { repository } = project;
    const values = {
      'ph-type': project.type, 'ph-id': project.id, 'ph-name': project.name, 'ph-description': project.description,
      'ph-status': project.status, 'ph-priority': project.priority, 'ph-repo-mode': repository?.mode || 'none',
      'ph-tech': project.techStack.join(', '), 'ph-tags': project.tags.join(', '), 'ph-notes': project.notes
    };
    if (repository) {
      Object.assign(values, {
        'ph-repo-url': repository.url, 'ph-branch': repository.defaultBranch,
        'ph-visibility': repository.visibility, 'ph-path': repository.projectPath
      });
    }
    Object.entries(values).forEach(([id, value]) => { $(id).value = value; });
  }

  function open(project = null) {
    editing = project;
    dataUnavailable = false;
    $('ph-form').reset();
    if (project) fill(project);
    else showNextId();
    $('ph-type').disabled = Boolean(project);
    $('ph-form-id').textContent = project?.id || 'PROJECT';
    $('ph-dialog-title').textContent = t(project ? 'edit' : 'newProject');
    showError('');
    showRepositoryFields();
    dialog.showModal();
  }

  const readForm = () => ({
    type: $('ph-type').value, name: $('ph-name').value, description: $('ph-description').value,
    status: $('ph-status').value, priority: $('ph-priority').value, repoMode: $('ph-repo-mode').value,
    repoUrl: $('ph-repo-url').value, defaultBranch: $('ph-branch').value, visibility: $('ph-visibility').value,
    projectPath: $('ph-path').value, techStack: $('ph-tech').value, tags: $('ph-tags').value, notes: $('ph-notes').value
  });

  function submit(event) {
    event.preventDefault();
    const input = readForm();
    if (dataUnavailable) return showError(t('dataUnavailable'));
    if (!input.name.trim()) return showError(t('formNameRequired'));
    if (input.repoMode === 'monorepo' && !input.projectPath.trim()) return showError(t('pathRequired'));
    const result = editing ? service.update(editing.id, input) : service.create(input);
    if (!result.ok) return showError(failureText(result));
    dialog.close();
    onSaved();
  }

  // Another tab saved while the window is open: adopt its data but keep what the user typed.
  function adoptOtherTab() {
    dataUnavailable = !service.refresh();
    if (dataUnavailable) return showError(t('dataUnavailable'));
    if (!editing) {
      showNextId();
      return showError('');
    }
    const unchanged = service.getProject(editing.id)?.updatedAt === editing.updatedAt;
    showError(unchanged ? '' : t('changedElsewhere'));
  }

  $('ph-form').addEventListener('submit', submit);
  $('ph-close').addEventListener('click', () => dialog.close());
  $('ph-cancel').addEventListener('click', () => dialog.close());
  dialog.addEventListener('close', () => onClosed(dataUnavailable)); // also covers the Escape key
  $('ph-type').addEventListener('change', showNextId);
  $('ph-repo-mode').addEventListener('change', showRepositoryFields);

  return { open, isOpen: () => dialog.open, adoptOtherTab };
}
