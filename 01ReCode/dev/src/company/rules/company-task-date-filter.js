import { addDays, getLocalDateKey, normalizeDateKey } from '../shared/company-date.js';

export function matchesTaskDueDate(record, filter, today = getLocalDateKey()) {
  if (!filter) return true;
  const dueDate = normalizeDateKey(record?.due_date);
  switch (filter) {
    case 'overdue':
      return Boolean(dueDate) && dueDate < today && record?.status !== 'completed';
    case 'today':
      return Boolean(dueDate) && dueDate === today;
    case 'next7':
      return Boolean(dueDate) && dueDate >= today && dueDate <= addDays(today, 6);
    case 'none':
      return !dueDate;
    default:
      return true;
  }
}
