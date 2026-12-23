// Single entry of the Company module. The parts start in a fixed order:
//   1. customers  fills the mount
//   2. business   needs the mount; adds the navigation and the business panels   (not written yet)
//   3. records    needs the navigation; adds transactions, documents, cashflow
import { setContext } from './shared/company-context.js';
import { parts } from './shared/company-parts.js';
import { activate as activateCustomers, init as initCustomers } from './customers/customers.js';
import { init as initRecords } from './records/records.js';

function init(ctx) {
  setContext(ctx);
  initCustomers();
  initRecords(); // does nothing until the business part provides its navigation
  // The existing E2E tests read these names; the module itself uses `parts`.
  window.CompanyWebsite = parts.customers;
  window.CompanyRecords = parts.records;
}

window.PlannerModules.register({
  id: 'company', name: '个人公司', owner: '项目所有者',
  mount: '#company-workspace-root', workspace: 'company',
  init, activate: () => { activateCustomers(); }
});
