// Single entry of the Company module (modular framework batch 10a).
// Design: docs/modular-framework-company-design-2026-12-10.md section 3.2.
// The three parts used to boot themselves and relied on the order of three <script> tags
// in index.html. The order is now explicit:
//   1. website  - fills #company-workspace-root (customers)
//   2. business - needs the root; installs #cw-business-nav and the business panels
//   3. records  - needs the business nav; adds transactions, documents and cashflow
// window.CompanyWebsite / CompanyBusiness / CompanyRecords are still defined when each file loads.
import { setContext } from './company-context.js';
import { init as initWebsite, activate as activateWebsite } from './company-website.js';
import { init as initBusiness, activate as activateBusiness } from './company-business.js';
import { init as initRecords } from './company-records-workspace.js';

function init(ctx) {
  setContext(ctx); // batch 10b: the parts read auth, i18n and workspace through company-context.js
  initWebsite(ctx);
  initBusiness(ctx);
  initRecords(ctx);
}

// Lifecycle L3: one activate replaces the two workspace listeners of website and business (same order as before).
// Each part still checks that the company workspace is current, so the legacy listener below can share it.
function activate() {
  activateWebsite();
  activateBusiness();
}

function legacyInit() {
  init();
  window.addEventListener('planner-workspace-change', activate);
}

if (window.PlannerModules) {
  window.PlannerModules.register({ id: 'company', name: '个人公司', owner: '项目所有者', mount: '#company-workspace-root', workspace: 'company', init, activate });
} else if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', legacyInit, { once: true });
} else {
  legacyInit();
}
