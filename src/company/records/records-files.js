// Attachments dialog: list, upload, download and delete private files of one record.
import { isStorageUrl, uploadToSignedUrl } from '../shared/company-api.js';
import { auth, reportError } from '../shared/company-context.js';
import { $, button, dateText, el, showMessage } from '../shared/company-dom.js';
import { formatFileSize, groupFilesByParent, validateUploadCandidate } from '../rules/company-records-rules.js';
import { request } from './records-api.js';
import { filesOf, state } from './records-state.js';
import { t } from './records-text.js';

const CHECK_ERRORS = { tooLarge: 'fileTooLarge', empty: 'fileEmpty', typeNotAllowed: 'fileTypeNotAllowed', nameInvalid: 'fileNameInvalid' };
const filePath = file => '/files/' + encodeURIComponent(file.id);
const feedback = (message, kind) => showMessage('cw-files-feedback', message, kind);
const showFailure = (error, fallback = 'failed') => feedback(error.message || t(fallback), 'error');

let onFilesChanged = () => {};

export function initFiles({ onChange }) {
  onFilesChanged = onChange;
  const dialog = $('cw-records-files');
  $('cw-files-close').addEventListener('click', () => dialog.close());
  $('cw-files-upload').addEventListener('click', uploadSelectedFile);
  dialog.addEventListener('click', event => { if (event.target === dialog) dialog.close(); });
  dialog.addEventListener('close', () => {
    state.attachmentsFor = null;
    $('cw-files-input').value = '';
  });
}

export function openAttachments(record) {
  state.attachmentsFor = record;
  $('cw-files-eyebrow').textContent = 'ATTACHMENTS';
  $('cw-files-title').textContent = t('attachmentsTitle') + ' · ' + record.title;
  $('cw-files-close').setAttribute('aria-label', t('close'));
  $('cw-files-limit').textContent = t('attachmentLimit');
  $('cw-files-upload').textContent = t('upload');
  $('cw-files-input').setAttribute('aria-label', t('upload'));
  feedback('');
  renderFiles();
  $('cw-records-files').showModal();
  refreshFiles();
}

async function refreshFiles() {
  const { attachmentsFor: record, session } = state;
  if (!record) return;
  try {
    const result = await request('/files?' + new URLSearchParams({ parent_record_id: record.id }).toString());
    if (session !== state.session) return;
    state.filesByParent[record.id] = groupFilesByParent(result?.items)[record.id] || [];
    renderFiles();
  } catch (error) {
    showFailure(error);
  }
}

function renderFiles() {
  const record = state.attachmentsFor;
  const files = record ? filesOf(record) : [];
  $('cw-files-list').replaceChildren(...files.map(fileRow));
  if (record && !files.length) $('cw-files-list').append(el('li', 'cw-files-empty', t('noAttachments')));
}

function fileRow(file) {
  const info = file.data?.file || {};
  const text = el('div', 'cw-files-text');
  text.append(
    el('strong', '', info.fileName || file.title),
    el('small', '', formatFileSize(info.fileSize) + ' · ' + dateText(info.uploadedAt || file.created_at))
  );
  const buttons = el('div', 'cw-card-actions');
  buttons.append(
    button(t('download'), 'secondary', () => downloadFile(file)),
    button(t('delete'), 'cw-delete', () => deleteFile(file))
  );
  const item = el('li', 'cw-files-item');
  item.append(text, buttons);
  return item;
}

// ---------- Upload ----------
async function uploadSelectedFile() {
  const record = state.attachmentsFor, input = $('cw-files-input'), file = input.files?.[0];
  if (!record || state.uploading) return;
  if (!file) { feedback(t('chooseFile'), 'error'); return; }
  const check = validateUploadCandidate(file);
  if (!check.ok) { feedback(t(CHECK_ERRORS[check.error]), 'error'); return; }
  const account = auth();
  if (!account) { feedback(t('loginRequired'), 'error'); return; }

  state.uploading = true;
  $('cw-files-upload').disabled = true;
  feedback(t('uploading'));
  try {
    await uploadFile(record, file, check, account.key);
    input.value = '';
    await refreshFiles();
    feedback(t('uploaded'), 'success');
    onFilesChanged();
  } catch (error) {
    showFailure(error, 'uploadFailed');
  } finally {
    state.uploading = false;
    $('cw-files-upload').disabled = false;
  }
}

// Three steps: get a signed URL, send the file to storage, confirm it with the API.
async function uploadFile(record, file, check, apiKey) {
  const descriptor = { parent_record_id: record.id, file_name: check.name, mime_type: check.mimeType, file_size: check.size };
  const signed = await request('/files/upload-url', 'POST', descriptor);
  if (!signed?.path || !isStorageUrl(signed.upload_url)) throw new Error(t('uploadFailed'));

  let response;
  try {
    response = await uploadToSignedUrl(signed.upload_url, file, check.mimeType, apiKey);
  } catch (error) {
    reportError(error, 'records-upload');
    throw new Error(t('uploadFailed'));
  }
  if (response.status === 413) throw new Error(t('fileTooLarge'));
  if (!response.ok) {
    const error = new Error(t('uploadFailed'));
    reportError(error, 'records-upload');
    throw error;
  }

  try {
    await request('/files', 'POST', { ...descriptor, path: signed.path });
  } catch (error) {
    // The object is already in storage. Ask the server to remove it unless a record
    // references it, so a failed confirmation leaves no orphaned file. Best effort.
    try { await request('/files/abort', 'POST', { parent_record_id: record.id, path: signed.path }); } catch { /* keep the first error */ }
    throw error;
  }
}

// ---------- Download and delete ----------
async function downloadFile(file) {
  try {
    const signed = await request(filePath(file) + '/download-url');
    if (!isStorageUrl(signed?.url)) throw new Error(t('failed'));
    const link = el('a');
    Object.assign(link, { href: signed.url, rel: 'noopener', target: '_blank' });
    document.body.append(link);
    link.click();
    link.remove();
  } catch (error) {
    showFailure(error);
  }
}

async function deleteFile(file) {
  if (!window.confirm(t('confirmDeleteFile') + '\n' + (file.data?.file?.fileName || file.title))) return;
  try {
    await request(filePath(file), 'DELETE');
    await refreshFiles();
    feedback(t('deleted'), 'success');
    onFilesChanged();
  } catch (error) {
    showFailure(error);
  }
}
