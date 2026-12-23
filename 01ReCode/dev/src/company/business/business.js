// Business: the second Company part. Adds the navigation, the lists and the dialogs.
import { isCompanyWorkspace, root } from '../shared/company-context.js';
import { parts } from '../shared/company-parts.js';
import { invalidateRecords, loadCustomerRelations, loadRecords } from './business-data.js';
import { mountDialogs, openActivityHistory, openProjectById } from './business-dialogs.js';
import { mountEditor, openRelatedRecord } from './business-editor.js';
import { bindLists, createListsPanel, listPages } from './business-lists.js';
import {
  mountNav, openCustomer, refreshCurrentTab, registerPages, relabelNav,
  showCustomerFollowups, showCustomerProjects, showProjectFollowups, showProjectTasks, switchTab
} from './business-nav.js';

const customersPage = {
  tab: 'customers', label: 'customers', panelId: 'cw-customer-panel',
  onClick: () => parts.customers?.refresh()
};

export function init() {
  const customerPanel = root().querySelector('.cw-panel');
  customerPanel.id = 'cw-customer-panel';
  // The overview and analysis pages (next batch) go before the customers page.
  registerPages([customersPage, ...listPages]);
  mountNav(customerPanel);
  customerPanel.after(createListsPanel());
  mountEditor(root());
  mountDialogs(root());
  bindLists();

  parts.business = Object.freeze({
    refresh: refreshCurrentTab, switchTab, openCustomer, openProject: openProjectById, openRelatedRecord, openActivityHistory,
    showCustomerProjects, showCustomerFollowups, showProjectFollowups, showProjectTasks,
    loadCustomerRelations, loadRecords, invalidateRelations: invalidateRecords
  });
  window.addEventListener('planner-language-change', relabelNav);
  window.addEventListener('planner-auth-change', () => {
    invalidateRecords();
    if (isCompanyWorkspace()) refreshCurrentTab();
  });
  switchTab('customers');
}

// Called when the company workspace is entered again.
export function activate() {
  if (isCompanyWorkspace()) refreshCurrentTab();
}
