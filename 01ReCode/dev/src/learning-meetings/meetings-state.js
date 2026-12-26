// Shared page state. Only the entry module changes meetings and loadError.
export const state = {
  meetings: [],
  loadError: null,        // set while stored data is unreadable: only an import can save then
  view: 'list',           // list | form | ai
  renderedView: 'list',
  editingId: null,
  pendingImport: null,    // the preview: result of parseImport() and the text it came from
  importError: null,      // error of the last preview, shown only inside the AI import view
  aiMonth: '',            // YYYY-MM selected in the AI helper
  aiSource: '',           // raw event text pasted by the user
  aiPaste: '',            // JSON text in the import box; kept when the page is rendered again
  promptOpen: false,      // the full prompt is unfolded
  filters: { format: 'all', fee: 'all', region: 'all' },
  message: null           // { key, vars, danger }, see show() in meetings-text.js
};
