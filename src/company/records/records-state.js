// State shared by the record views. Kept in memory only.
export const PAGE_SIZE = 20;
export const TABS = ['transactions', 'documents', 'cashflowTrends'];

export const state = {
  tab: '', busy: false, reloadPending: false,
  session: 0,             // changes on sign-in and sign-out; replies to earlier reads are then dropped
  customers: [], projects: [], transactions: [], documents: [],
  cashflowTransactions: [], cashflowCurrency: 'JPY',
  filesByParent: {},
  editing: null,          // record open in the editor, null for a new one
  attachmentsFor: null,   // record whose attachments are open
  uploading: false,
  filters: {
    transactions: { query: '', direction: '', status: '', currency: '', customerId: '', offset: 0 },
    documents: { query: '', documentType: '', status: '', customerId: '', offset: 0 }
  }
};

export const isTransactions = () => state.tab === 'transactions';
export const currentFilters = () => state.filters[state.tab] || state.filters.transactions;
export const customerName = id => state.customers.find(customer => customer.id === id)?.title || '';
export const projectName = id => state.projects.find(project => project.id === id)?.title || '';
export const filesOf = record => state.filesByParent[record.id] || [];
export const dataOf = record => record?.data && typeof record.data === 'object' ? record.data : {};

// After a sign-in change nothing of the previous account may stay visible.
export function clearRecords() {
  state.session++;
  Object.assign(state, {
    customers: [], projects: [], transactions: [], documents: [], cashflowTransactions: [], filesByParent: {}
  });
}
