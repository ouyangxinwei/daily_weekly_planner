// Shared page state. Only the entry module changes meetings and loaded.
export const state = {
  meetings: [],
  loaded: false,          // false while stored data is unreadable: normal saves are blocked
  view: 'list',           // list | form | ai
  renderedView: 'list',
  editingId: null,
  pendingImport: null,
  importError: '',        // JSON parse / import errors, shown only inside the AI import view
  aiMonth: '',            // YYYY-MM selected in the AI helper
  aiSource: '',           // raw event text pasted by the user
  filters: { format: 'all', fee: 'all', region: 'all' },
  message: '',
  messageDanger: false
};
