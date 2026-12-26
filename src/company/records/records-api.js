// Requests of the records part and complete list reads.
import { createRequest } from '../shared/company-api.js';
import { parts } from '../shared/company-parts.js';
import { fetchCompleteList, IncompleteDataError } from '../shared/company-record-loader.js';
import { errorMessage, t } from './records-text.js';

// Customers and projects may come from the business cache when it is younger than this.
const SHARED_MAX_AGE_MS = 15000;

export const request = createRequest('records', {
  loginRequired: () => t('loginRequired'),
  wrongProject: () => t('failed'),
  network: () => t('failed'),
  failure: errorMessage
});

export async function fetchAll(recordType) {
  try {
    return await fetchCompleteList(request, '/records?record_type=' + recordType, { label: recordType });
  } catch (error) {
    throw error instanceof IncompleteDataError ? new Error(t('failed')) : error;
  }
}

// Reusing the business cache saves requests under the company-api rate limit.
export const fetchShared = recordType =>
  parts.business ? parts.business.loadRecords(recordType, SHARED_MAX_AGE_MS) : fetchAll(recordType);
