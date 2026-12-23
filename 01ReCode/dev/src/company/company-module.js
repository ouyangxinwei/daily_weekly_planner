// Single entry of the Company module. The parts start in a fixed order:
//   1. customers  fills the mount
//   2. business   needs the mount; adds the navigation, analysis pages, lists and dialogs
//   3. records    needs the navigation; adds transactions, documents, cashflow
import { setContext } from './shared/company-context.js';
import { parts } from './shared/company-parts.js';
import { activate as activateBusiness, init as initBusiness } from './business/business.js';
import { activate as activateCustomers, init as initCustomers } from './customers/customers.js';
import { init as initRecords } from './records/records.js';

function init(ctx) {
  setContext(ctx);
  initCustomers();
  initBusiness();
  initRecords();
  // The existing E2E tests read these names; the module itself uses `parts`.
  window.CompanyWebsite = parts.customers;
  window.CompanyBusiness = parts.business;
  window.CompanyRecords = parts.records;
}

window.PlannerModules.register({
  id: 'company', name: '个人公司', owner: '项目所有者',
  mount: '#company-workspace-root', workspace: 'company',
  init, activate: () => { activateCustomers(); activateBusiness(); }
});
