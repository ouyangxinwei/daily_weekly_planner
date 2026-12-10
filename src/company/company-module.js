// Single entry of the Company module (modular framework batch 10a).
// Design: docs/modular-framework-company-design-2026-12-10.md section 3.2.
// The three parts used to boot themselves and relied on the order of three <script> tags
// in index.html. The order is now explicit:
//   1. website  - fills #company-workspace-root (customers)
//   2. business - needs the root; installs #cw-business-nav and the business panels
//   3. records  - needs the business nav; adds transactions, documents and cashflow
// window.CompanyWebsite / CompanyBusiness / CompanyRecords are still defined when each file loads.
import { setContext } from './company-context.js';
import { init as initWebsite } from './company-website.js';
import { init as initBusiness } from './company-business.js';
import { init as initRecords } from './company-records-workspace.js';

function init(ctx) {
  setContext(ctx); // batch 10b: the parts read auth, i18n and workspace through company-context.js
  initWebsite(ctx);
  initBusiness(ctx);
  initRecords(ctx);
}

if (window.PlannerModules) {
  window.PlannerModules.register({ id: 'company', name: '个人公司', owner: '', mount: '#company-workspace-root', init });
} else if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => init(), { once: true });
} else {
  init();
}
