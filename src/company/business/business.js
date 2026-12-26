// Business: the second Company part. Adds the navigation, the analysis pages, the lists and the dialogs.
import { isCompanyWorkspace, onAuthChange, root } from '../shared/company-context.js';
import { parts } from '../shared/company-parts.js';
import { contributionPage } from './analysis/contribution.js';
import { customerHealthPage } from './analysis/customer-health.js';
import { decisionPage } from './analysis/decision.js';
import { deliveryPage } from './analysis/delivery.js';
import { overviewPage } from './analysis/overview.js';
import { projectCustomerPage } from './analysis/project-customer.js';
import { todosPage } from './analysis/todos.js';
import { trendsPage } from './analysis/trends.js';
import { invalidateRecords, loadCustomerRelations, loadRecords } from './business-data.js';
import { mountDialogs, openActivityHistory, openProjectById } from './business-dialogs.js';
import { mountEditor, openRelatedRecord } from './business-editor.js';
import { bindLists, clearLists, createListsPanel, listPages } from './business-lists.js';
import {
  mountNav, openCustomer, refreshCurrentTab, refreshPage, registerPages, relabelNav,
  showCustomerFollowups, showCustomerProjects, showProjectFollowups, showProjectTasks, switchTab
} from './business-nav.js';
import { state } from './business-state.js';
import { statusText } from './business-text.js';

// In the order of the navigation.
const analysisPages = [
  overviewPage, todosPage, projectCustomerPage, trendsPage, decisionPage, contributionPage, customerHealthPage, deliveryPage
];
const customersPage = {
  tab: 'customers', label: 'customers', panelId: 'cw-customer-panel',
  onClick: () => parts.customers?.refresh()
};

export function init() {
  const customerPanel = root().querySelector('.cw-panel');
  customerPanel.id = 'cw-customer-panel';
  registerPages([...analysisPages, customersPage, ...listPages]);
  mountNav(customerPanel);
  customerPanel.before(...analysisPages.map(page => page.createPanel()));
  customerPanel.after(createListsPanel());
  mountEditor(root());
  mountDialogs(root());
  bindLists();
  analysisPages.forEach(page => page.bindPanel());

  parts.business = Object.freeze({
    refresh: refreshCurrentTab, switchTab, openCustomer, openProject: openProjectById, openRelatedRecord, openActivityHistory,
    showCustomerProjects, showCustomerFollowups, showProjectFollowups, showProjectTasks,
    loadCustomerRelations, loadRecords, invalidateRelations: invalidateRecords, statusText
  });
  window.addEventListener('planner-language-change', relabelNav);
  // Nothing of the previous account may stay visible.
  onAuthChange(() => {
    state.session++;
    Object.assign(state, { customers: [], projects: [] });
    invalidateRecords();
    analysisPages.forEach(page => page.clear());
    clearLists();
    if (isCompanyWorkspace()) refreshPage(); // the customers and records parts do the same for theirs
  });
  switchTab('customers');
}

// Called when the company workspace is entered again.
export function activate() {
  if (isCompanyWorkspace()) refreshCurrentTab();
}
