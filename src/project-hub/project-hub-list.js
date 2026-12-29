// Statistics, filters and projects, shown as cards or as rows.
import { createElement } from '../platform/shared/dom.js';
import { formatDate, statusText, t } from './project-hub-text.js';

const $ = id => document.getElementById(id);
const el = (tag, className, text, children) => createElement(tag, { className, text }, children);

export function bindFilters(onChange) {
  ['ph-search', 'ph-filter-type', 'ph-filter-status', 'ph-filter-repo'].forEach(id => $(id).addEventListener('input', onChange));
}

function filterProjects(projects) {
  const query = $('ph-search').value.trim().toLocaleLowerCase();
  const matches = (id, value) => $(id).value === 'all' || $(id).value === value;
  return projects
    .filter(project => matches('ph-filter-type', project.type)
      && matches('ph-filter-status', project.status)
      && matches('ph-filter-repo', project.repository?.mode || 'none')
      && [project.id, project.name, project.description, project.notes, ...project.tags, ...project.techStack]
        .join(' ').toLocaleLowerCase().includes(query))
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)); // newest first
}

const button = (label, onClick) => createElement('button', { type: 'button', className: 'ph-button ph-quiet ph-small', text: label, onclick: onClick });
const githubLink = (project, className, label) =>
  createElement('a', { className, href: project.repository.url, target: '_blank', rel: 'noopener noreferrer', text: label });

// The lines that both views only show on demand.
function detailLines(project) {
  const { repository } = project;
  return [
    el('p', '', t('created') + ': ' + formatDate(project.createdAt)),
    project.notes && el('p', '', project.notes),
    repository && el('p', '', t('repo') + ': ', [githubLink(project, '', repository.url)]),
    repository?.projectPath && el('p', '', t('path') + ': ' + repository.projectPath)
  ];
}

const typeTag = project => el('span', 'ph-type-tag is-' + project.type, project.type.toUpperCase());
const statusTag = project => el('span', 'ph-status-tag status-' + project.status, statusText(project.status));

function projectMeta(project) {
  const { repository } = project;
  return el('div', 'ph-project-meta', undefined, [
    el('span', '', t('priority') + ': ' + t(project.priority)),
    el('span', '', t(repository?.mode || 'noRepo')),
    repository?.projectPath && el('code', '', repository.projectPath),
    project.techStack.length && el('span', '', project.techStack.join(' · ')),
    project.tags.length && el('span', 'ph-tags', project.tags.map(tag => '#' + tag).join(' '))
  ]);
}

// actions: { edit, archive, restore }, each called with the project.
function projectFooter(project, actions) {
  const buttons = project.status === 'archived'
    ? [button(t('restore'), () => actions.restore(project))]
    : [button(t('edit'), () => actions.edit(project)), button(t('archiveAction'), () => actions.archive(project))];
  return el('div', 'ph-project-footer', undefined, [
    el('small', '', t('updated') + ': ' + formatDate(project.updatedAt)),
    el('div', 'ph-card-actions', undefined, [project.repository && githubLink(project, 'ph-button ph-quiet ph-small', t('github')), ...buttons])
  ]);
}

function projectCard(project, actions) {
  const heading = el('div', 'ph-project-head', undefined, [
    el('div', 'ph-project-title', undefined, [
      typeTag(project), el('code', 'ph-project-id', project.id), el('h3', '', project.name)
    ]),
    statusTag(project)
  ]);
  return el('article', 'ph-project-card', undefined, [
    heading,
    el('p', 'ph-project-description', project.description || '—'),
    projectMeta(project),
    el('details', 'ph-project-details', undefined, [el('summary', '', t('details')), ...detailLines(project)]),
    projectFooter(project, actions)
  ]);
}

// Only number, name and description; the rest of the card opens under the row.
function projectRow(project, actions) {
  return el('details', 'ph-project-row', undefined, [
    el('summary', '', undefined, [
      el('code', 'ph-project-id', project.id),
      el('strong', 'ph-row-name', project.name),
      el('span', 'ph-row-description', project.description || '—'),
      el('span', 'ph-row-toggle', t('details'))
    ]),
    el('div', 'ph-row-body', undefined, [
      el('div', 'ph-row-tags', undefined, [typeTag(project), statusTag(project)]),
      el('p', 'ph-project-description', project.description || '—'),
      projectMeta(project),
      el('div', 'ph-project-details', undefined, detailLines(project)),
      projectFooter(project, actions)
    ])
  ]);
}

function emptyNote(hasProjects) {
  const [title, text] = hasProjects ? ['noMatchTitle', 'noMatchText'] : ['emptyTitle', 'emptyText'];
  return el('div', 'ph-empty', undefined, [el('h3', '', t(title)), el('p', '', t(text))]);
}

// view: 'cards' or 'rows'.
export function renderList(projects, actions, view) {
  const count = status => projects.filter(project => project.status === status).length;
  $('ph-total').textContent = projects.length;
  $('ph-active').textContent = count('active');
  $('ph-planned').textContent = count('planned');
  $('ph-archived').textContent = count('archived');

  const shown = filterProjects(projects);
  $('ph-count').textContent = shown.length + ' ' + t('countUnit');
  const item = view === 'rows' ? projectRow : projectCard;
  $('ph-project-list').classList.toggle('is-rows', view === 'rows');
  $('ph-project-list').replaceChildren(
    ...(shown.length ? shown.map(project => item(project, actions)) : [emptyNote(projects.length > 0)])
  );
}
