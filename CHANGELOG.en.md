# Documentation consolidation: feature guides and AI collaboration rules — 2026-12-10

- Consolidate the weather, stock, learning-meetings, and personal/admin entry guides into the feature and system guide, retaining data fields, caching, source limitations, security boundaries, historical issues, and pending tests.
- Incorporate still-valid request templates, data compatibility, security, and verification rules from the AI collaboration guide into the AI coding standard. Obsolete project-background claims are not retained as current rules.
- Preserve all five original documents unchanged under docs/archive/feature-guides/.
- Update README and documentation navigation only; no application code, version, database, or deployment configuration is changed.

# V10.73.35 Test Screens Entry as a Helper Link and Workspace Return Fix — 2026-12-03

- The start page keeps only two primary entry cards: Personal Entry and Admin Entry.
- Test Screens moves from a third card to a short text link in the lower-right corner of the entry page; clicking it still opens `test-screens.html` directly.
- The version number stays in the lower-left corner; the Test Screens link and the version number are fixed to the lower-right and lower-left corners respectively.
- Update the entry-routing documentation, README, and entry E2E test. Authentication, role control, the Personal/Admin workspaces, and the test page logic are unchanged.
- Update the version to 10.73.35 and refresh the Service Worker cache key.
- Fix the shared logout handler so it safely clears password inputs only when the dynamically managed fields exist. This preserves the Firefox password-prompt fix while restoring return-to-entry behavior for both Personal and Admin workspaces.
- Add Playwright regression tests that log into each role, click its actual return control, and verify that the outer entry is restored and dynamic password fields are removed.
- No authentication request, role policy, local planner data, cloud data schema, or sync API is changed.

# V10.73.34 Documentation and Version Metadata Alignment — 2026-12-02

- Align feature documentation with the current main implementation for Development Diary, Learning Meetings, the Magnificent Seven stock dashboard, the Admin workspace, Agent workflow, and standalone Test Screens, including their data boundaries.
- Summarize Phase 3-B-B through Phase 3-D-A: monthly cashflow, status history, activity timeline, business decision center, customer/project contributions, customer relationship health, and project delivery analysis. Deployment and browser acceptance remain separate evidence states.
- Replace stale “four-module” overall-backup references with the current seven-module scope and refresh the project overview, company-workspace roadmap, and README.
- Align VERSION, package.json, initial/runtime page version labels, release-dialog default, and Service Worker cache identifier to 10.73.34.
- This is primarily a documentation and version-metadata consistency update; no business data schema, Supabase database, Edge Function, or production business data is changed.

# V10.73.33 Move Test Screens to the Public Outer Entry — 2026-12-02

- Move Test Screens out of the admin navigation and place it alongside Personal and Admin on the outer entry-selection screen.
- Test Screens opens directly without login or admin-role verification; its return link goes back to the outer entry-selection screen.
- Preserve the existing authentication, role control, and workspace flows for Personal and Admin.
- Inspect the technical lab storage boundary: it uses a dedicated IndexedDB database. No code was found that reads the planner's personal plans, account profile, or company business data.
- Restore the admin top navigation to its original five modules and add E2E coverage for unauthenticated test-screen access.
- Update the version to 10.73.33 and refresh the Service Worker cache identifier.

# V10.73.32 Restore Personal and Admin Entry Navigation — 2026-12-02

- Fix an unintended truncation of `index.html` introduced in V10.73.31. Restore the complete workspace scripts, admin module navigation, subworkspace code, and the script references for `role-control.js` and `entry-flow.js`.
- Keep Test Screens as the direct sixth admin navigation link; remove the legacy test-screen iframe overlay and the old System Maintenance link.
- Restore the original Personal/Admin entry → login → matching workspace flow.
- Remove the obsolete iframe embedded-mode and postMessage return bridge from the test page; retain only standalone browser-history return.
- Do not change authentication requests, Supabase RPC, account permissions, data-access rules, or the database.
- Update the version to 10.73.32 and refresh the Service Worker cache identifier.

# V10.73.31 Make the Sixth Admin Entry Open the Standalone Test Page Directly — 2026-12-02

- Refine Test Screens as a direct page link in the sixth position of the admin top navigation, at the same level as the existing five module entries. Clicking it opens `test-screens.html` immediately, without an extra content panel or a second button.
- Keep the first five admin modules and their panel-switching behavior unchanged. Test Screens is not registered as a regular content panel and does not depend on their internal state.
- Continue using `test-navigation.js` to restore the original same-origin admin page from browser history, including its previous module state, without re-authentication or logout events.
- Do not change login authentication, role control, Supabase, the database, the personal workspace, or the business logic of the original five admin modules.
- Update admin navigation E2E coverage for six top-level entries, the original five panels, and direct entry to and return from the standalone test page.
- Update the version to 10.73.31 and refresh the Service Worker cache identifier.

# V10.73.30 Make Test Screens the Sixth Independent Admin Module — 2026-12-02

- Promote Test Screens from a developer link inside System Maintenance to the sixth top-level admin module, alongside Data Management, Account & Sync, Agent Management, System Maintenance, and Version Information.
- Keep the existing standalone `test-screens.html` page and test projects; the new module provides a consistently styled navigation link.
- Remove the dedicated test-screen iframe overlay, parent-page open/close messaging, and related event coupling. Open the test page through normal same-tab navigation.
- Use the existing `test-navigation.js` parent-history restoration for the return link, restoring the original logged-in admin page and selected sixth module without re-authentication or logout events.
- Do not change login authentication, role control, Supabase, the database, the personal workspace, or the business logic of the other five admin modules.
- Update admin navigation regression coverage for all six modules, standalone test-screen navigation, nested lab returns, and restoration of the logged-in admin workspace.
- Update the version to 10.73.30 and refresh the Service Worker cache identifier.

# V10.73.29 Fix Embedded Script Template Termination — 2026-12-02

- Fix the embedded test-screen HTML template: its literal `</script>` was incorrectly interpreted by the browser's HTML parser as the end of the outer script.
- Escape the closing tag in the JavaScript template source so the generated document still receives the intended closing tag while the parent inline script remains intact.
- No login authentication, Supabase, database, or business behavior is changed.
- Update the version to 10.73.29 and refresh the Service Worker cache key.

# V10.73.28 Login Entry-Flow Diagnostics — 2026-12-02

- Add temporary diagnostic logs to the shared personal/admin login flow, covering entry selection, form submission, the Supabase login RPC result, authentication events, workspace entry, logout handling, and UI transitions.
- Record timestamps, trusted-event flags, target control IDs, page visibility, and hidden states for the entry, login, and workspace views to identify why login may return to the entry chooser.
- Do not log usernames, passwords, Supabase URLs, client keys, or other authentication material. Authentication rules, RPCs, database behavior, and personal/admin business logic remain unchanged.
- Add Playwright regression coverage for both personal and admin login paths and a diagnostic guide.
- This is a temporary investigation release. After reproducing the issue, provide the browser-console `[Planner Entry Diagnostic]` entries before selecting a root-cause fix. No speculative login behavior change is included.
- Update the version to 10.73.28 and refresh the Service Worker cache key.

# V10.73.27 Keep Admin Test Screens Inside the Workspace — 2026-12-02

- Open Test Screens in an iframe workspace inside the existing admin page instead of navigating away or reloading the logged-in admin document.
- Keep the Technical Research Lab and its experiment pages inside that same iframe. Returning to the test list and choosing “Return to System Maintenance” sends a same-origin message that closes the iframe workspace and reveals the original admin page.
- Preserve the existing admin-entry fallback for direct visits to `test-screens.html`.
- Update the Playwright regression test to assert that the admin URL and logged-in System Maintenance module remain unchanged throughout the navigation path.
- No changes to authentication, password validation, Supabase, database, personal workspace, or experiment business logic.
- Update version to 10.73.27 and refresh the Service Worker cache key.
- Fix parent-return links that reloaded parent pages and discarded the original admin page history while navigating from Test Screens through the Technical Research Lab and its experiment pages.
- Add `test-navigation.js` to use browser history only for explicitly marked parent links whose referrer matches the target page, restoring the original parent document.
- Test Screens now uses history return only when its referrer is the project app; direct visits retain the admin-entry fallback.
- Add an end-to-end Playwright path: Admin System Maintenance → Test Screens → Technical Research Lab → Currency Experiment → Lab → Test Screens → original Admin System Maintenance, asserting that login is not shown again.
- No changes to authentication, password validation, experiment business logic, or the personal workspace.
- Update version to 10.73.26 and refresh the Service Worker cache key.

# V10.73.25 Fix Test Screens Return Navigation — 2026-12-01

- When Test Screens is opened from Admin > System Maintenance > Developer Tools, its Back link now restores the exact previous page instead of reloading the admin login entry.
- Returning preserves the admin session and the System Maintenance module. Direct visits retain the admin-entry URL as a fallback.
- Add a Playwright regression test covering entry from System Maintenance and return without showing the login form.
- Update the version and Service Worker cache key to 10.73.25.

# V10.73.24 Admin Subfeatures as In-Page Workspaces — 2026-12-01

- Keep the five top-level admin module tabs visible. The 10 secondary features that previously opened modal dialogs now switch into the main workspace without opening a modal popup.
- Add a “Return to [module]” control above each feature page. Switching to another top-level module exits the current feature page automatically.
- Convert Repository Management, Category Management, Trash, Archived, Account & Sync, Agent Workflow, Runtime Logs, System Health Check, Automation Tests, and Release History to in-page views.
- Render runtime-log details inside the log page. Keep the category-delete confirmation dialog for the destructive confirmation step.
- Preserve the existing JSON download/file-picker flows and the Test Screens page link.
- Preserve existing feature control IDs, handlers, business data, APIs, authentication, and the personal workspace. Update admin navigation regression coverage, version metadata, and the Service Worker cache key.
- Source and test assertions are updated; actual Playwright execution, real-browser acceptance, and Pages deployment must be confirmed from the results for this commit.

# V10.73.23 Login and Admin Navigation Fixes — 2026-12-01

- Fix the mismatch where the entry form collected the gate URL/key but Supabase requests re-read the separate sync settings fields. On login submit, copy the entry URL/key into the sync settings before validating credentials.
- Move the five-module admin navigation initializer out of the PDF export HTML template and into the main page document so the admin workspace tabs receive their click handlers.
- Update the admin login E2E case to leave the sync key empty and provide only the entry-gate key, verifying that login no longer depends on hidden sync configuration.
- No changes to Supabase RPCs, database schema, account validation rules, existing feature control IDs, or personal/admin role routing.

# V10.73.22 Modular Admin Workspace — 2026-12-01

- Replace the flat admin toolbar with five switchable modules: Data Management, Accounts & Sync, Agent Management, System Maintenance, and Version Information. The module navigation remains visible while switching panels.
- Standardize the size of feature buttons and use coordinated colors by module. Move “Test Screens” into a subdued Developer Tools area under System Maintenance.
- Move “Log out / Return to entry” to the shared header while reusing the existing logout flow.
- Preserve all existing feature control IDs, event handlers, dialogs, JSON import/export, account sync, and business logic. The personal workspace is unchanged.
- Add Playwright regression coverage and update VERSION, package.json, and the Service Worker cache identifier.

# 2026-12-01 AI Work Management temporarily switches to JSON-only maintenance

- Remove the “Upload to cloud” and “Download from cloud” buttons from the AI Work Management UI. If local data cannot be read, recovery is offered through JSON only.
- Keep the existing JSON import/export workflow. AI tool data is temporarily backed up and restored manually with JSON files; this workspace no longer calls the Supabase snapshot API.
- Keep the existing Supabase ai_work_management_data table, columns, RLS, RPCs and Edge Function unchanged. The cloud schema is retained but is not exposed through this UI for now.
- Update the Playwright regression test to verify JSON controls remain visible and both cloud-sync buttons are absent.

# V10.73.21 Default AI Work Management Sort by Overall Rating — 2026-11-30

- AI Work Management now defaults to overall rating in descending order (5 to 1 stars); unrated tools remain last.
- Preserve the rating-header direction toggle, rating dropdown sort, name/click/recent sorts, and existing filters.
- Sorting changes only the current view; it does not modify tool ratings, business timestamps, JSON backups, or Supabase snapshots.
- Add a Playwright regression test for the default sort direction and unrated-item placement.

# V10.73.20 Learning Meetings as an In-Page Module — 2026-11-30

- Replace the Learning Meetings popup dialog with an in-page workspace consistent with the other modules.
- Selecting Learning Meetings displays its content in the page; selecting another module or workspace exits the view.
- Preserve manual CRUD, filters, AI-assisted import, JSON import/export, and .ics export. The local storage key, data format, and cloud-sync boundaries remain unchanged.
- Update version, Service Worker cache key, and project documentation.
- Source structure reviewed; Playwright and real-browser acceptance were not run. Confirm Pages deployment from the Actions run for this main commit.

# V10.73.19 Development Diary Navigation Scroll Fix — 2026-11-30

- Fix the page automatically scrolling down to the diary content area after selecting Development Diary.
- Remove `scrollIntoView()` from the module click handler. Diary module activation, state switching, the second-row "+ Add Entry" button, and the existing diary form and data flow are preserved.
- Other module navigation, diary business logic, data structures, Supabase APIs, and sync behavior are unchanged.
- Update the runtime version, Service Worker cache key, and development handoff document.
- Static code review completed; Playwright and real-browser acceptance were not run. Confirm Pages deployment from the Actions run for this main commit.

# V10.73.18 Module Navigation and Action Row Separation — 2026-11-30

- Put the nine Plan workspace entries on one dedicated first row: Plan, Work, Language, Organize, Results, Future, Memo, Development Diary and Learning Meetings.
- The first row now handles module navigation only. It stays on one line and scrolls horizontally when the available width is insufficient.
- Added a consistent second-row action area. Plan, Work, Language, Organize, Results, Future and Memo reuse one context-aware create button whose label follows the active module; Development Diary has its own “+ Add Entry” action.
- Moved the diary create action out of the diary heading and into the shared second row. It still opens the existing diary form and save flow; no diary data or API behavior changed.
- Unified action-button styling while keeping administrator management tools separate.
- Updated the three-language changelogs, feature guide, development history, current handoff, version metadata and Service Worker cache identifier.
- Code and documentation were updated; real-browser acceptance and Pages deployment remain unconfirmed.

# V10.73.17 Unified Shared Workspace Header — 2026-11-30

- Consolidated the brand name and tagline, language selector, theme toggle, four workspace links and sign-out control into one shared navigation region.
- Added one authoritative grid layout: brand and display settings sit above the workspace navigation on desktop; workspace links and sign-out share a consistent navigation region. Narrow screens use the same responsive rules in every workspace.
- Moved plan-module controls and administrator tools out of the shared header into a separate workspace-tools region. Existing workspace rules may hide those tools without affecting shared navigation.
- Removed Company and Language workspace CSS overrides for shared navigation; added workspace-header.css to the Service Worker cache.
- Added regression assertions for the shared header, brand, language, theme, workspace links and sign-out.
- Playwright and real-browser acceptance have not been run. Confirm Pages deployment from the Actions run for the latest main commit.

# V10.73.16 Company Workspace Navigation Fix — 2026-11-30

- Fixed the legacy top-action visibility selector in company-website.css so the shared sign-out button is no longer hidden in the Company Website workspace.
- Strengthened narrow-screen navigation: the top action row stays on one horizontally scrollable line; workspace buttons cannot wrap or shrink; sign-out is explicitly visible.
- Updated the Service Worker cache version and added Company workspace navigation regression assertions.
- This addresses the Company-specific CSS omission in V10.73.15. Playwright has not been run and Pages deployment is pending confirmation.

# V10.73.15 Shared Workspace Navigation and Sign-out — 2026-11-30

- Moved the personal sign-out button into the shared top navigation so it remains available in Plan, Language Learning, Company Website and AI Work Management workspaces.
- Reuses the existing sync-logout flow, preserving cloud-session cleanup, role-state cleanup and return-to-entry behavior. The administrator sign-out control is unchanged.
- On narrow screens, the four workspace buttons stay on one row; the workspace switcher scrolls horizontally when space is limited instead of wrapping into multiple rows.
- Updated the Service Worker cache version and added regression coverage for workspace navigation and sign-out. Playwright has not been run and Pages deployment is not confirmed.

# V10.73.14 Clickable Overall Rating Sort — 2026-11-29

- The AI tools table's Overall Rating column header is now clickable. The first click sorts from 5 stars to 1 star; the next click reverses to 1 through 5 stars.
- The header arrow and aria-sort attribute indicate the active direction. Unrated tools always remain at the bottom.
- Existing rating dropdown sorting, other sort options, filters and rating editing remain available.
- Added Playwright regression coverage for both directions and unrated placement. Script syntax checks passed; Playwright has not been run and Pages deployment is not confirmed.

# V10.73.13 AI Tool Ratings and Account Management Removal — 2026-11-29

- Reframed AI Work Management as an AI tools library. Each tool has one overall 1–5 star rating, including an unrated state, inline star editing, edit-form clearing, rating filters and rating sorting.
- Removed the legacy account-management feature completely: account model, account list/dialog/CRUD, account types, model-account links, account status, rate-limit/recovery fields, account priority, account statistics/filters, and account-related delete restrictions.
- The planner application's own sign-in credentials and Supabase credential validation are unchanged.
- Upgraded the LocalStorage schema from v1 to v2. Legacy local data migrates automatically, preserving tools, categories, click statistics and the original updatedAt; ratings default to null and old account data is discarded. Failed migration leaves the original stored value intact.
- New JSON exports contain no account fields. Legacy schema v1 JSON remains importable; tool data is retained and account records are ignored. Ratings are validated as null or integers from 1 to 5.
- Legacy cloud schema v1 snapshots remain downloadable and are converted to v2. New uploads use schema v2 only.
- Preserved the single Supabase JSONB snapshot, business timestamp comparison, overwrite confirmation, second cloud read, expected_updated_at concurrency guard, local-snapshot change check and failure protection.
- Updated the Supabase Edge Function and database RPC validation. Playwright regression tests were updated but not run. Real-browser acceptance and Pages deployment are not confirmed.

# V10.73.12 AI Work Management Supabase Manual Cloud Sync — 2026-11-29

- Added “Upload to Cloud” and “Download from Cloud” for AI Work Management, reusing the app's existing username/password session without storing passwords or authentication keys.
- Added a dedicated `ai_work_management_data` snapshot table: one row per existing planner account, with a single `payload jsonb` field for tools, accounts, categories and click statistics, plus a server-side `updated_at` concurrency token.
- Added the `ai-work-management-api` Edge Function. It revalidates existing database credentials on every request; the table has RLS enabled and direct access by anon/authenticated roles is revoked.
- Before upload/download, compares local and cloud snapshot `updatedAt` values (data last-modified times), displays both times and the comparison, and asks before overwriting. It re-reads the cloud snapshot after confirmation and uses the server timestamp for atomic concurrency protection.
- Sync operations do not replace the data last-modified time with the sync time. Downloads preserve the cloud snapshot's original `updatedAt`. Changes during confirmation cancel the operation; failures preserve existing data.
- Playwright regression tests were added but not run. Real-browser acceptance and GitHub Pages deployment are not confirmed. The Supabase table and Edge Function are deployed; end-to-end validation with a real login is still required.

# V10.73.11 AI Work Management JSON Backup and Restore — 2026-11-29

- Added JSON export and import for the complete AI tool, account, category, and click-statistics data.
- Imports validate format, schema version, record relationships, and HTTP(S) website URLs. Records merge by ID; local records absent from the file are retained, and create/update counts are shown for confirmation.
- Invalid files, cancelled imports, and local-storage failures leave existing data unchanged. A JSON backup can also restore the workspace when local data is unreadable.
- Manual cloud sync is not implemented yet. The preliminary Supabase design is one row per user with one JSONB snapshot field, not multiple business-detail tables.
- Added Playwright regression coverage. Automated tests, post-change browser acceptance, and Pages deployment have not yet been verified.

# V10.73.10 AI Work Management Audit Fix — 2026-11-29

- Fixed the undefined URL-validation function used when creating or editing AI tools; both flows now use the shared HTTP(S)-only validator.
- Revalidate stored URLs when rendering tool links. Historical non-HTTP(S) URLs are displayed as plain text and are not clickable.
- Added account-status filtering for Available, Rate-limited, Disabled, and Pending accounts.
- Added Playwright regression coverage for tool creation/editing, account creation, status filtering, and unsafe URL handling.
- Regression tests are included but were not run before this commit. Manual browser acceptance and Pages deployment remain pending.

# V10.73.9 Restore Entry Cloud Login — 2026-11-29

- Restored account sign-in after choosing the Personal or Admin entry. A successful sign-in establishes the cloud session before entering the workspace, so whole-cloud upload/download is available without opening the Account & Sync dialog.
- Kept Account & Sync in the Admin management toolbar for connection settings, re-authentication, and logout.
- Corrected logout state ordering so the app reliably returns to the entry chooser.
- Preserved whole-cloud timestamp comparison, overwrite confirmation, remote re-check, and failure protection.
- Static checks completed; real-browser login and whole-cloud upload/download acceptance remains pending.

# V10.73.8 Whole-Cloud Sync Event Delegation Fix — 2026-11-29

- Changed the one-click whole-cloud upload/download actions to document-level event delegation registered at the very start of the main script, so clicks are not lost if the panel is rebuilt or later initialization is interrupted.
- Show immediate click acknowledgement before starting the sync operation, and surface startup errors instead of failing silently.
- Preserved the existing data validation, overwrite confirmation, and failure-protection flow. Real-browser upload, download, and data-integrity acceptance remains pending.
- Updated runtime version, VERSION, package.json, Service Worker cache, and all three changelogs.

# V10.73.7 Cloud Sync Button Binding Fix — 2026-11-29

- Moved current-module and seven-module upload/download click bindings earlier, before the remaining rendering and data initialization, so a later initialization error cannot leave visible sync buttons inert.
- Explicitly set the seven-module upload/download buttons to `type="button"` to prevent accidental form submission if the surrounding markup changes.
- Static code checks are complete; real-browser login, upload, download, and data-integrity acceptance remains pending.
- Updated runtime version, VERSION, package.json, Service Worker cache, and all three changelogs.

# V10.73.6 Page Return Navigation Fix — 2026-11-29

- Fixed the administrator Test Screens route: it now opens in the current tab, and “Return to Admin” no longer sends users to the personal/admin entry chooser.
- Added an `?entry=admin` return route so Test Screens restores the administrator workspace without logging out.
- The Technical Research Lab home now returns to the Test Screens directory. IndexedDB and Wiki subpages now return to the Lab home instead of the project entry.
- Audited app dialogs: ordinary close actions preserve the underlying page; closing a runtime-log detail keeps the log window open; internal back/close flows in Learning Meetings, AI Management, and Company Business retain their parent view.
- Updated runtime version, VERSION, package.json, Service Worker cache, and all three changelogs. Static navigation checks are complete; real-browser click acceptance remains pending.

# V10.73.5 Agent Admin Entry and Admin Logout — 2026-11-29

- Moved the Agent workflow entry from personal module navigation into the administrator management toolbar.
- Added an administrator “Log out / Return to Entry” action that reuses the existing logout flow, clears the cloud session, and returns to the personal/admin entry chooser.
- Added the Agent workflow JavaScript and CSS to the Service Worker precache list.
- Updated runtime version, VERSION, package.json, Service Worker cache, and all three changelogs. Static wiring checks pass; real-browser click acceptance remains pending.

# V10.73.4 Admin UI Separation and Button Wiring Audit — 2026-11-29

- The administrator entry now hides personal workspace switching, module navigation, and personal planner content, while keeping shared theme and language settings.
- Fixed a duplicate DOM ID shared by the sync panel and sync dialog so administrators see sign-in and connection-setting messages in the dialog.
- Audited administrator tools: Test Screens, Repository Management, Account & Sync, Category Management, Trash, Archived, planner JSON import/export, Release History, Runtime Logs, System Health Check, and Automation Tests all have matching DOM elements and event handlers or valid page links.
- This is a code/static wiring audit; real browser click-through acceptance is still pending. Updated runtime version, VERSION, package.json, Service Worker cache, and multilingual changelogs.

# V10.73.3 Plan Workspace Interaction Fix — 2026-11-29

- Removed the event binding for the deleted PDF export control, which previously threw during initialization and prevented later planner controls from being wired.
- Fixed cloud configuration code that still accessed fields from the removed startup login form.
- Planner creation, editing, search, and JSON backup handlers can now finish initialization; JSON backup visibility still follows the existing role-based UI rules.

# V10.73.2 Personal UI Interaction Fix — 2026-11-29

- Bind theme and planner module navigation handlers before local data loading/rendering so a data-loading or rendering error cannot leave core controls uninitialized.
- Guarded stale cloud-settings references to removed startup-form fields; configuration loading now updates only fields that still exist.
- Restored core personal-page interactions; real browser verification remains pending.

# V10.73.1 Entry Flow Fix — 2026-11-29

- Fixed personal/admin entry routing: selecting a mode now opens the existing Manman Planner workspace directly instead of navigating to a separate login page.
- Removed the standalone startup login form. Cloud account sign-in is now optional after entering the workspace, in the Account & Cloud Sync dialog.
- Both modes use the existing workspace and only change which interface tools are visible; backend authorization and database rules are unchanged.
- Added a cloud sign-in entry to the personal workspace sync panel; administrators can continue opening Account & Sync from management tools.
- Updated runtime version, Service Worker cache, and version declarations.

# V10.73.0 Admin Tool Organization and AI Work Management Phase 1 — 2026-11-28

- Grouped test screens, repository management, account and sync, category management, Trash, Archived, planner JSON import/export, and system diagnostics in the administrator interface; these management entries are hidden in the personal interface.
- Added an AI Work Management workspace entry. Moved module navigation to the second row and placed Development Diary after Memo.
- Preserved the existing Agent automation workspace and renamed its entry to “Agent Workflow” to distinguish it from the AI tool library.
- AI Work Management Phase 1 adds ten initial AI tools, an isolated local library, tool create/edit/hide/delete, multiple account management, rate-limit recovery reminders, search/filtering, and website click counts.
- AI data uses a dedicated LocalStorage key and is excluded from planner JSON backups and other module sync. Passwords, tokens, and API keys are not stored.
- Work scheduling, usage logs, manual cloud sync, and JSON migration remain for later phases. No cloud table or API was created.
- Updated Chinese, English, and Japanese text, Service Worker cache, and version declarations. Browser acceptance and Pages deployment remain to be confirmed.

# V10.72.1 Fail-Closed Local Data Protection — 2026-11-28

- Planner: invalid local JSON, plan records, recycle-bin records, or completion metadata now preserve the original localStorage value and lock writes for the affected module. The lock is cleared only by a validated backup import or an explicitly confirmed valid cloud restore.
- Learning meetings: corrupted JSON, non-array payloads, or any malformed record put the whole dataset into recovery mode instead of silently filtering records. Invalid import rows stop preview; recovery requires preview and explicit confirmation.
- Adds Playwright regression coverage for corrupted data, mixed-validity arrays, blocked writes, and explicit recovery; included in GitHub Actions.
- Bumps VERSION and package.json to 10.72.1; retains the V10.72 runtime feature identifier and existing Service Worker cache family.

# V10.72.0 Entry Routing and Learning Meetings Integration — 2026-11-26

- Learning meetings: JSON format errors are shown only below the paste box in the AI helper (with a hint to check quotes, commas and brackets) and are cleared when leaving it; they no longer appear on the list or form. Local data read failures are only logged to the console.
- Learning meetings: toolbar adds "🗑️ Clear all" and a total count; clearing asks for confirmation and suggests exporting a JSON backup first.
- The AI helper now works per **selected month**: a month picker plus a separate "Event information" box; the copied prompt contains the month and the event text, and the old "do not output vague dates" sentence is removed. Preview ignores events outside the month and shows how many. All times are Japan time.
- List filters: format (online / in person), fee (free / paid) and area (Tokyo / Yokohama), combined with AND and display-only. New field `feeType` (free / paid / unknown), detected from the cost text when not given and selectable in the form.
- Preserves the latest learning-meetings implementation from main: browser-local storage with JSON backup import/export. The Supabase migration and company-api routes remain in the repository but are not called by the frontend for now.
- Integrates the startup entry chooser: personal entry uses the existing sign-in flow; the administrator entry opens a public, read-only monitoring view and is not an authorization boundary.
- Merges localized entry strings, learning-meetings UI references, scripts and service-worker cache entries. Aligns VERSION, package.json and runtime version to 10.72.0.

# V10.71 amendment: learning meetings maintained locally — 2026-11-27 (committed directly to main; testing pending)

- company-api still returned NOT_FOUND after deployment (cause under investigation). Learning meetings now bypass company-api and are stored in this browser (localStorage `planner:learning_meetings`), so no cloud is needed.
- Adds "Export JSON backup" and "Import JSON file" for backups and moving between devices; imports use the same preview as the AI helper and skip same title + date.
- The cloud design (migration and the company-api /learning-meetings routes) stays in the repo but is no longer called by the front end; see docs/archive/feature-guides/learning-meetings.md to restore it.

# V10.71 Learning meetings — 2026-11-27 (committed directly to main; migration / company-api deployment and testing pending)

- Adds "Learning Meetings" to track study sessions, talks, seminars and expos, grouped into upcoming and past, with add, edit and delete.
- AI parsing helper: copy the provided prompt to an AI, paste the returned JSON back, preview and import in bulk; entries missing required fields or duplicating an existing title and date are skipped.
- .ics export (single or all): timed events are converted to UTC, all-day end dates follow the exclusive-end rule, and files include DTSTAMP, stable UIDs and 75-octet line folding. Google Calendar ignores reminders on import.
- Data is stored in the private learning_meetings_data table via company-api GET/PUT /learning-meetings with existing credential checks, separate from planner backups and snapshots.
- Requires applying migration 20261127090000_learning_meetings_cloud.sql and redeploying company-api. Deployment steps and the test checklist are in docs/archive/feature-guides/learning-meetings.md.

# V10.70 Bulk clear repository list and GitHub full export — 2026-11-26 (merged to main; Actions and Pages deployment succeeded; local manual acceptance pending)

- Added a “Clear list” action with a confirmation dialog showing the number of records. Cancel makes no cloud write; confirm replaces only the current account's repository array with an empty array.
- The confirmation explains that the operation cannot be undone in the app. It does not delete GitHub repositories, original JSON backups, the Supabase table row, or other business data. Export a JSON backup first if needed.
- Added a “GitHub export prompt” link. An AI tool uses its already-authorized GitHub connector to paginate through accessible repositories and produce the existing import-compatible JSON v1 format; exports are split when exceeding 1,000 records or 1 MiB.
- Added Playwright mock-API coverage for cancel/confirm and static contract validation. No database migration or company-api deployment is required.

# V10.69 Interface mode (role) selection — 2026-11-26 (committed directly to main; browser testing pending)

- After sign-in, users are asked once to choose a role: "Personal user" (simple interface hiding release notes, runtime logs, health check and automated tests) or "Administrator" (full interface). Closing the dialog without choosing keeps the full interface.
- Account & Sync gains "Switch role"; signing out clears the role so the next sign-in asks again.
- This only changes what is shown; it is not access control. The role is stored in this browser only (planner:user_role) and is never synced or backed up.
- The role is applied before first paint to avoid flicker; the dialog supports the dark theme and Chinese/English/Japanese. Adds role-control.js to the offline cache.
- Only syntax checks and CI static validators were run; the browser test checklist is in docs/archive/feature-guides/user-role-mode.md.

# V10.68 Private cloud repository management — 2026-11-26 (migration applied, company-api v10 deployed; Pages deployed; browser acceptance pending)

- Reuses the existing single-account oooo login through PlannerCompanyContext and company-api.
- Adds a dedicated Supabase repository_cloud_data table with RLS and no direct anon/authenticated access; server RPCs revalidate the existing credentials.
- Adds authenticated GET/PUT /repositories routes. Repository CRUD and confirmed JSON imports persist to the dedicated cloud table, isolated from planner snapshots.
- Keeps the existing oooo.repository-management v1 JSON format. An empty cloud library waits for the user's explicit import of the 16-record JSON held locally; the private repository list is not shipped as a public static asset.
- Removes repository-specific LocalStorage persistence. Existing browser-only records are not migrated automatically; export them before importing to cloud if needed.
- Supabase migration is applied and RLS/privilege checks passed; company-api v10 is deployed. GitHub Pages deployment succeeded (Run `45732359753`) and GitHub Actions validation passed (Run `45732358997`); real browser import/refresh verification remains pending.

# V10.67 GitHub Repository Management — 2026-11-26 (development)

- Added a standalone Repository Management entry and workspace, seeded with 16 GitHub repositories.
- Supports manual create, edit and delete of planner entries, with category, tech stack, status, priority, special tags and notes.
- Added search, category/status/tag filters, priority sorting and summary counts.
- JSON import validates the schema and previews added/updated/skipped records. After explicit confirmation, records are merged by repository ID or GitHub URL; local entries absent from the file are preserved. Full JSON export is supported.
- Repository data uses a dedicated LocalStorage key and is excluded from planner backups and Supabase snapshots. Deleting an entry never deletes the GitHub repository.
- Initial categories are provisional, tech stacks are blank, statuses are “To review”, and every seed entry is tagged “To verify”.
- This version is currently on development only. Browser acceptance is pending; it has not been merged into main or deployed.

# V10.66 Project planned vs. actual progress analysis — 2026-11-26

- Added a Project Delivery Analysis view to compare current actual progress with a linear calendar-time estimate based on project start and planned due dates.
- Shows total projects, on-track projects, projects behind schedule, overdue projects and projects with incomplete plan dates; project titles open existing details.
- Variance is shown in percentage points. Four configurable initial bands are used: 0 or above, -1 to -10, -11 to -25, and below -25.
- A same-day plan is 100% on its planned date; dates before the start are 0%; projects past the due date are separately marked overdue. Completed projects are excluded from delay risk and cancelled projects are omitted.
- Missing dates, invalid dates and start dates later than due dates are explicitly identified; no variance is calculated for them.
- Reuses existing paginated project caching and data.progress_percent. No database/API, Supabase, RLS, Edge Function or production business-data changes. Supports Chinese, English, Japanese and responsive layouts.
- Planned progress is a calendar-time estimate, not actual effort or a historically saved baseline.

# V10.65 Customer relationship health and follow-up opportunities — 2026-11-25

- Added a customer relationship health view combining customers, active projects and follow-up records.
- Identifies overdue follow-ups, pending follow-ups without a next date, active-project customers with stale contact, and customers without follow-up history.
- Prioritizes urgent / needs-attention / opportunity signals and shows last contact, next follow-up and linked active projects with direct navigation.
- The 30-day contact threshold is an explicit rule, not an AI customer score, customer-value estimate or churn prediction.
- No database/API changes or production business-data writes; zh/en/ja and responsive layouts are supported.

# V10.64 Customer and project cashflow contribution — 2026-11-25

- Added customer- and project-level cashflow contribution views for completed and planned transactions over the last 12 months.
- Supports JPY / CNY / USD selection without currency conversion.
- Shows customer income share, transaction counts and transactions not linked to a customer or project.
- Customer and project views are independent attribution dimensions. A transaction linked to both appears in both views and must not be added across dimensions.
- Cancelled transactions are excluded; planned and completed amounts remain separate; net cashflow is not profit.
- No database/API changes or production business-data writes; zh/en/ja and responsive layouts are supported.

# V10.63 Business Decision Center — 2026-11-25

- Added a unified business decision center combining customers, projects, tasks, follow-ups and transactions.
- Summarizes operating KPIs and overdue, blocked and upcoming work as prioritized actions with direct navigation.
- Shows the last 12 months of completed income, expense, net cashflow and planned amounts separately for JPY / CNY / USD; no currency conversion.
- Brings recent activity history and recently updated business records into one view. The activity feed reads histories for the six most recently updated customer/project/task/follow-up records; missing history is not interpreted as proof that no activity occurred.
- No database schema changes or Supabase migrations; reuses complete paginated reads, Basic authentication and the existing activity-history API.
- Clarifies that net cashflow is not accounting profit; supports Chinese, English, Japanese and responsive layouts.

# V10.62 Business Activity Timeline — 2026-11-25

- Added a unified per-record activity timeline for customer, project, task and follow-up records, covering creation, field edits, status transitions and deletion.
- Ordinary edits store changed field names only; no old/new values or JSONB snapshots are copied. Status events reuse the V10.61 status history.
- Delete events retain minimal record identity and title context; no historical backfill is fabricated.
- Added authenticated, paginated `GET /activity-history` using the existing Basic authentication and owner isolation.
- Derived automatic project progress changes are excluded from activity noise; zh/en/ja UI is supported.

# V10.61 Business Status History — 2026-11-24

- Added database-level status audit for projects, tasks and customer follow-ups. Initial status and each actual status change are recorded with old/new values and database timestamps.
- Added a private history table with RLS enabled and direct client-role access revoked; reads use the existing authenticated company-api boundary.
- Added per-record status timelines and changed project/task completion trends to use actual completion transition timestamps.
- Pre-release history is not backfilled because it cannot be reliably reconstructed from current status or updated_at.

# V10.60 Monthly cashflow trends by currency — 2026-11-24

- Added a Monthly cashflow workspace showing the last 12 calendar months with JPY / CNY / USD selection.
- Monthly completed income, completed expense and net are grouped by transaction date. Planned income/expense are summarized separately; cancelled transactions are excluded.
- Currencies remain separate: no FX conversion or cross-currency total. Amounts use exact BigInt micro-units.
- Reads the complete transaction set through the existing paginated company-api. No database schema, RPC, Edge Function or Supabase configuration changes.
- Supports Simplified Chinese, English, Japanese and responsive mobile layout.

# V10.59 Attachments for customers, projects, tasks and follow-ups — 2026-11-24

- Added attachment entry points to customer cards and project, task and follow-up lists, reusing the existing private attachment manager.
- Reuses company-api v6 signed uploads/downloads, content-signature checks, the 10 MiB limit, orphan cleanup and deletion protection; no public Storage URLs are introduced.
- Added Simplified Chinese, English and Japanese labels. Existing transaction and business-document attachments remain unchanged.
- No database schema, RLS, authentication, backup format or business-record changes.

# V10.58 Complete company record reads — 2026-11-21

- Fixed related projects, tasks and follow-ups on customer cards and project details being limited to the first 100 records (an `Array.map` index was passed as the record limit).
- Task due-date filters, follow-up/project relation filters and customer/project choices in editors now read complete data. Incomplete pagination (empty page, short page, changing total, count mismatch) shows an error instead of silently using partial data.
- Added a short-lived cache: changing filters or pages no longer repeats requests; opening a page reuses data up to 15 seconds old; Refresh reads again; any create/edit/delete clears the cache. This reduces the chance of hitting the company-api limit of 30 requests per minute.
- Too many requests (429) now shows a clear message; a failed related-information read shows "unavailable" instead of 0.
- Project & customer overview: the follow-up count on customer rows is now labelled "Follow-ups"; clicking "Overdue projects" opens the project list filtered to overdue projects (new "Overdue only" project filter).
- company-api internal task and attachment scans also verify pagination completeness (takes effect after redeploying company-api).
- Attachments: the server checks that file content matches its type (a renamed .exe is rejected); if registering an uploaded file fails, the browser asks the server to delete it so no orphaned file is left.
- Transaction amounts: the server also rejects more than 6 decimal places.
- Aligned phase statuses and version numbers across the company website docs.
- No database, RLS or record format changes.

# V10.57 Development Diary V1 — 2026-11-21

- Added a standalone Development Diary module, separate from plans and tasks, with no completion state or due date.
- Supports activity date, title, details, fixed category, up to five tags and optional duration; entries can be backdated, edited and deleted.
- The default weekly view shows all seven days, including empty days; also supports day view, previous/next week navigation and return to the current week.
- Search historical titles, details and tags (up to 50 results), with fixed-category filtering.
- Reuses the existing custom account login. Every diary RPC validates the username/password and scopes operations to that user. Passwords remain in runtime memory only and are not persisted in browser storage.
- Uses an isolated `diary_entries` table and is excluded from planner JSON backups and cloud snapshots. Plans, company data, weather and stock data are not modified.
- Supports Chinese, English, Japanese, dark theme and mobile layouts; diary errors are contained within the diary area.

# V10.56 Company workspace: transactions, business documents and private attachments — 2026-11-21

- Added Transactions: income/expense, amount, currency (JPY/CNY/USD), status, date and category, optionally linked to a customer and project. Totals are calculated per currency (completed income/expense, net, planned) with no exchange-rate conversion.
- Added Business documents: quotes, contracts, invoices, orders and receipts with number, status, date and validity, optionally linked to a customer and project.
- Transactions and documents can hold private attachments (up to 10 MB; PDF, images, TXT/CSV, Office files), uploaded and downloaded through short-lived signed URLs issued by company-api and stored in private Storage.
- company-api v6 adds /files endpoints plus transaction/document validation; new migration for the private `company-documents` bucket. **Attachments work only after the migration and Edge Function are deployed.**
- Chinese, English and Japanese labels with responsive layouts; existing customer, project, task, follow-up and Phase 2 views are unchanged.

# V10.55 Magnificent Seven stock dashboard — 2026-11-21

- Added a Magnificent Seven stock dashboard directly below the homepage weather section for AAPL, MSFT, NVDA, AMZN, GOOGL, META and TSLA.
- Shows daily closes, daily and weekly changes for the latest trading week in US Eastern dates, with expandable OHLCV details; dates follow returned market data rather than assuming weekend or holiday sessions.
- Added a dedicated Supabase `stock-market-api` Edge Function proxy. No provider key is exposed in the frontend. The current source is Yahoo Finance's unofficial public Chart endpoint; possible delays and availability limitations are disclosed.
- Added 10-minute server cache, 15-minute browser cache, manual refresh and cached-data fallback; supports Chinese, English, Japanese, dark theme and responsive layouts.
- Does not modify company-api, business database, RLS, authentication or planner cloud-sync data.

# V10.54 Company workspace: business trends and period review — 2026-11-20

- Added weekly (last 8 weeks) and monthly (last 6 months) business trend views.
- Summarizes new/completed projects, new/completed tasks and customer follow-up records, with absolute change versus the previous period.
- Reads complete paginated project, task and follow-up records from company-api v5; switching period does not refetch data.
- Clearly labels completion timing as an updated_at proxy for records currently marked completed; no exact completion timestamp or historical status snapshots are implied.
- Added Chinese, English and Japanese labels with responsive layouts.
- No database, RLS, Edge Function, authentication or production business data changes.

# V10.53 Company workspace: project and customer overview — 2026-11-20

- Added a dedicated project and customer overview with project status distribution, average progress, completed/overdue projects, customer project coverage and recent activity.
- Project rows show customer, status, progress and task completion; customer rows summarize project counts and follow-ups.
- Metrics are calculated from complete paginated customer, project, task and follow-up records. Items link to existing details and editing workflows.
- Added Chinese, English and Japanese labels with responsive layouts; retained the business overview, to-do center and existing CRUD.
- Reuses company-api v5 and public.company_records. No database, RLS, Edge Function, authentication or production business data changes.

# V10.52 Company workspace: unified to-do center — 2026-11-20

- Add a unified to-do center for overdue tasks, tasks due today, tasks due in the next 7 days, open tasks without due dates, and pending customer follow-ups.
- The next-seven-day task group covers the seven calendar days after today and does not overlap with the today group.
- Group items by type and show task project/status/due date plus follow-up customer/project links and next-follow-up date state.
- Open the existing task or follow-up editor directly from each item, reusing current CRUD rather than creating duplicate records.
- Load complete paginated task, follow-up, project, and customer records; API or pagination failures display an error instead of a misleading empty list.
- Add Simplified Chinese, English, Japanese, and responsive layouts while preserving the overview, CRUD, project progress linkage, and relationship navigation.
- Reuse company-api v5 and public.company_records. No database, RLS, Edge Function, or production business-data changes.

# V10.51 Company workspace: business overview dashboard — 2026-11-20

- Add a business overview entry with customer, active project, open task, and pending follow-up KPIs.
- Show overdue tasks, tasks due today, tasks due within the next 7 calendar days, and overdue pending follow-ups; each item opens the corresponding filtered workspace.
- Show recently updated projects, recent tasks, and recent customer follow-ups with shortcuts to project details or record editing.
- Read all four record types through paginated API requests and verify stable totals and complete page counts. Failed or incomplete reads show an error instead of misleading zero values.
- Add Simplified Chinese, English, Japanese, and responsive layouts while preserving existing CRUD, project progress linkage, and cross-module navigation.
- Reuse company-api v5 and existing company_records. No database, RLS, Edge Function, or production business-data changes.

# V10.50 Company workspace: task due-date quick filters — 2026-11-20

- Add quick task filters for overdue, due today, the next 7 calendar days (including today), and tasks without a due date.
- Combine due-date filtering with task-name search, task status, and project filters.
- Fetch the complete task set before applying filters and calculating the matching total/pagination, so matching tasks are not missed on other server pages; clamp the page when the result set shrinks.
- Overdue means a due date before the browser's local today and a status other than completed. Other date filters continue to respect the selected status filter.
- Add Simplified Chinese, English, and Japanese labels while preserving task CRUD, automatic project progress linkage, and relationship navigation.
- Reuse the existing due_date and status fields. Frontend, styles, tests, version metadata, and docs only; no database schema, migrations, RLS, company-api v5, or production business-data changes.

# V10.49 Company workspace: direct editing from relationship previews — 2026-11-20

- Customer-card previews for projects, tasks, and follow-ups are now actionable and open the selected record in its editor.
- Project-detail previews for related tasks and follow-ups also open the corresponding editor directly, without requiring a trip through the full list.
- Preserve customer/project associations when editing related records; close the project-details dialog before opening the editor to avoid nested modal dialogs.
- Add keyboard focus and hover affordances while retaining existing navigation, CRUD, and filters across Chinese, English, and Japanese.
- Frontend, styles, tests, version metadata, and docs only. No database, company-api v5, authentication, or production business-data changes.

# V10.48 Company workspace: relationship filter context — 2026-11-20

- Clearly show the customer or project that scopes a list after cross-module navigation, so filtered results are not mistaken for missing records.
- Add a consistent Clear relationship filter action to return to the full list; changing the follow-up project filter clears the previous customer scope.
- Cover customer-to-project, customer/project-to-follow-up, and project-to-task contexts while preserving search, status filters, pagination, and CRUD.
- Frontend, styles, version metadata, and documentation only. No database, company-api v5, authentication, or production business-data changes.

# V10.47 Company workspace: related information overview — 2026-11-20

- Customer cards now summarize related project, task, and follow-up counts, with up to three records previewed in each group.
- Project details now preview related tasks and follow-ups, including status, dates, task descriptions, and follow-up outcomes; up to six records per group are shown, with existing navigation retained for full lists.
- Relationships use existing customer/project IDs and parent-record links. No database schema or company-api changes.
- Added Chinese, English, and Japanese labels, responsive layouts, and Playwright mock-API assertions. Existing CRUD, cross-module navigation, and project progress linkage remain unchanged.

# V10.46 Company workspace: cross-module navigation — 2026-11-20

- Added customer-card shortcuts to view the customer's projects and follow-ups.
- Customer names in project cards link back to the customer; project details now link to the customer, project tasks, and project follow-ups.
- Task cards open their parent project details; follow-up cards link to the related customer and project.
- Customer/project navigation applies relationship-ID filters and reads across list pages so linked records are not limited to the currently visible page.
- Customer navigation focuses the selected customer record while preserving existing CRUD, progress linkage, and authentication behavior.
- Added Playwright mock-API coverage for cross-module navigation. No database schema or company-api changes.

# V10.45 Project task and progress linkage — 2026-11-20

- Added Manual and Automatic from tasks project progress modes.
- Automatic mode calculates completed tasks ÷ all project tasks, rounded to a whole percentage; projects with no tasks show 0%.
- Manual progress is stored separately. Automatic calculations never overwrite it, and switching back to Manual restores the last manual value.
- A database trigger recalculates affected projects when tasks are created, deleted, completed/uncompleted, or reassigned.
- Project cards and details show the active progress mode; Automatic mode also shows completed/total task counts.
- Existing projects remain compatible: missing mode fields default to Manual and their current progress is preserved as the manual value.
- Added a database migration, Edge Function validation for progress fields, Chinese/English/Japanese copy, and Playwright coverage for both modes.

# V10.44 Company workspace: project task management — 2026-11-20

- Added a Project Tasks workspace with project, title, and status filters plus pagination.
- Tasks can be created, edited, and deleted. Every task must belong to a project and supports To do, In progress, Blocked, and Completed statuses, an optional due date, and a description.
- Tasks reuse the existing `task` record type in `company_records`; `parent_record_id` points to the project and `due_date` stores the deadline. No new database table or authentication change.
- Added a Manage Tasks entry in project details. Projects referenced by tasks or follow-ups remain protected from deletion.
- Extended `company-api` with project task listing and server-side project/status validation; added Chinese, English, and Japanese UI plus Playwright mock-API CRUD coverage.

# V10.43 Company workspace: project details and progress — 2026-11-20

- Added a project details dialog showing its customer, status, start date, target date, and description.
- Added manually managed progress as an integer percentage from 0 to 100, displayed on project cards and in the details view. Legacy projects without a progress value display 0%.
- Stores progress in the existing `company_records` project JSONB field `data.progress_percent` and reuses `company-api`; no database table, auth, RLS, RPC, or cloud-sync changes.
- Added Chinese, English and Japanese labels, responsive details layout, and Playwright mock-API coverage for creating, viewing, and updating progress.

# V10.42 Company workspace: projects and follow-ups — 2026-11-20

- Added dedicated Projects and Business Follow-ups views alongside customer management.
- Projects support customer links, create/edit/delete, status, start and target dates, and descriptions.
- Follow-ups support customer and optional project links, contact method, follow-up time, outcome, next follow-up date, notes, and completion status.
- Reuses the existing generic `/records` API and `company_records`; no database migration, schema change, or change to planner authentication/sync.
- Added Chinese, English and Japanese UI, responsive layouts, and Playwright mock-API CRUD coverage. Automated tests do not write to production business data.

# V10.41 · Company Website Customer Workspace — 2026-11-20

- Added a separate Company Website workspace alongside the Planner and Language Study workspaces, without changing the existing seven planner modules or their sync partitions.
- Added the first customer-management workflow: search by customer name, filter by trade/software/ecommerce and status, paginate, create, edit, and delete customers.
- Customer records use the `customer` record type in `company_records`; contact, email, phone, website, address, and notes are stored in the record's JSONB `data` field.
- Reuses the existing Manman Planner account session. Credentials remain in memory and are sent to `company-api` over HTTPS Basic Authorization; no password is stored in LocalStorage and no service-role/secret key is exposed to the browser.
- Added an isolated frontend script and stylesheet, Chinese/English/Japanese labels, PWA cache entries, version updates, and a minimal Playwright test with a mocked API.
- Real customer CRUD still requires one browser-side verification with the existing account after Pages deployment; automated tests use a mock API and do not touch real customer data.

# V10.40 · Weekly Weather at the Bottom — 2026-11-20

- Moved the weather dashboard from the main home content to the bottom of the planner page, keeping plans and tasks as the primary focus.
- Shows seven days for Tokyo and Yokohama, including weekday/date, conditions, high/low temperatures, precipitation probability/amount, and maximum wind speed.
- Sorts each city's days by outdoor suitability: clear, dry, and calm days first; mostly dry moderate days next; rainy or windy days remain visible but appear later.
- Keeps a compact current-weather summary, 10-minute cache, manual refresh, and offline-cache fallback. Weather remains separate from planner data and Supabase sync.
- Updated Open-Meteo daily fields, acceptance coverage, app version, and Service Worker cache.

# V10.39 Homepage Weather Dashboard — 2026-11-20

- Added Tokyo and Yokohama weather using the free Open-Meteo API, Asia/Tokyo timezone and a two-day hourly forecast.
- Shows current conditions and rain/wind alerts for the next 12 hours.
- Added a 10-minute local cache, forced manual refresh and offline-cache fallback. Weather data is separate from planner data and Supabase sync.
- Added documentation and automated validation; bumped app and Service Worker versions.

# V10.38 · Language Workspace: TOEIC Question Bank — 2026-11-19

- Added a "TOEIC question bank" page to the language workspace, browsed as Set → Test → Part with breadcrumbs at each level, plus answered and correct counts and progress bars.
- Each Pt3/Pt4 group (3 questions) is shown on one page, with group chips and previous/next buttons; Pt1 shows 6 questions per page and Pt2 shows 5.
- Conversation and talk scripts are collapsed by default (answer first, then read the script), and the question is shown separately; content-card previews show only the question.
- Options can be picked directly. When a correct answer is filled in (starting with A–D, e.g. "C" or "C) …"), right and wrong are marked and the explanation is shown; without an answer, only the pick is recorded. Picks are stored in settings.toeic.picks and travel with JSON export and import; picks for the current group or page can be cleared. The first pick sets the item to "Learning".
- Placeholder options "[待补充 …]" are shown in a muted style, and questions that need a graphic are flagged. TOEIC items use the same layout on the detail page and in the practice centre.
- Items gain an optional exam field (set, test, part, number, group). Older data without it is recognised from the id (e.g. toeic-s06-t1-pt3-q044); anything else stays a plain item. The storage key and schemaVersion 2 are unchanged.
- Added tools/toeic_tool.py, which turns listening-test text into importable JSON (Pt1–Pt4 only) with a to-do list and a validation report. Question content is copyrighted, so import data stays local and is excluded in .gitignore.
- Language workspace is now V2.1.0. Updated app version and Service Worker cache; added V10.38 validation and TOEIC E2E tests; fixed an E2E selector that matched two buttons.

# V10.37 · No Extra Refresh After Updates — 2026-11-18

- Fixed: after a new release, the first page load still showed the old version and needed another refresh. The Service Worker was cache-first, serving the old cache before updating in the background.
- The Service Worker is now network-first: while online it checks the server for changes every time (unchanged files return a small 304), and uses the cache only when offline. Offline navigation to an uncached page falls back to the home page.
- Cross-origin requests such as Supabase no longer pass through the Service Worker; behavior is unchanged.
- This update itself still needs one refresh (the old Service Worker serves its cache one last time); from the next release on, opening the app shows the latest version.
- No changes to data, storage keys, or sync logic. Updated app version and Service Worker cache; added V10.37 validation.

# V10.36 · Sync Time Comparison Fix (Memo) — 2026-11-18

- Fixed: after a successful whole upload, a whole download still reported "local newer, cloud older". The cloud function planner_get_data rebuilds sync times for six modules only and omits Memo (added in V10.29), so the cloud's latest time was underestimated.
- Uploads (single module and whole) now also store all seven module times in the snapshot field _clientSyncMeta. Comparisons prefer server times and fall back to _clientSyncMeta, so Memo shows a time when synced on its own as well.
- No changes to the database, RPCs, tables, LocalStorage keys, or data formats. Upload once after updating so the cloud stores the new time information.
- Updated app version and Service Worker cache; added V10.36 validation.

# V10.35 · Language Learning Workspace V2 — 2026-11-18

- Added a Planner Workspace / Language Study Workspace switch in the top bar. The language workspace hides the module bar and planner area while keeping theme, interface language, account, and system tools. The last workspace is restored after refresh; switching never reloads module data, and Plan search, filters, and pagination are preserved.
- The Language module in the Planner Workspace shows its original task list again, renamed "Language Tasks", for planner tasks such as "study English for 30 minutes". Its data (personal-language:v1), categories, star statistics, move target, backups, and cloud partition are unchanged; during V10.34 the data was untouched but had no entry point.
- Learning status now has five states: Not started, Learning, Completed, Needs review, Mastered. Status changes only through study actions (open, complete session, needs review, mastered, relearn), each creating a learning record; editing content keeps its status.
- Added unit and level fields, unit/status filters, four sort orders, and 10-per-page pagination for Content, Mistakes, and Learning Records.
- Added a content detail view showing prompt/source, options, answer/meaning, and explanation by content type, plus editable personal notes. The former "explanation and notes" field is now labelled "Explanation"; its content is unchanged.
- Practice prefers items needing review and skips mastered items.
- Workspace data is upgraded to schemaVersion 2 under the same key. Before the first upgrade the original data is saved to personal-language-study-workspace:v1:pre-v2-backup. Unreadable data opens read-only and is never overwritten. Imports accept V1 and V2 backups.
- Rollback note: V10.34 cannot read V2 data and will overwrite it with empty data after any action. Export a JSON backup before rolling back.
- Updated release notes and maintenance docs in three languages, app version, and Service Worker cache; added V10.35 validation and E2E tests.
- GitHub automated tests no longer run the daily 90-minute stability test; they run functional tests with a 1-minute stability check on push to main or pull requests. Manual runs default to 10 minutes.

# V10.34 · Independent Language Learning Workspace — 2026-11-18

- Upgraded the existing Language entry into an independent learning workspace, replacing the planner content area while preserving the shared toolbar and module switching.
- Added Dashboard, Content, Practice, Mistakes, Learning Records, and Data Management.
- Supports English, Japanese, German, Russian, and Other; content types include vocabulary, grammar, reading, listening, questions, and other.
- Added create/edit/delete, search, language/type filters, answer reveal, mastered/mistake marking, and learning records. Deleting content preserves its learning history.
- Uses dedicated LocalStorage key personal-language-study-workspace:v1. It does not read legacy Language module data, access Supabase, or modify other modules.
- Added independent JSON import/export and Chinese/English/Japanese maintenance documentation. Imports are validated and confirmed, with a 5 MB limit.
- Added dedicated workspace JS/CSS and updated app version and Service Worker cache. TOEIC Study System is a design reference only; its code and data model are not reused.
- Known limits: self-review cards only; no automatic scoring, test sets, audio upload, spaced repetition, or cloud sync yet.

# V10.33 · Module Isolation and Memo Migration Stop — 2026-11-15

- Disabled automatic migration of one-star tasks into Memo during application startup. Data already in Memo remains untouched; nothing is deleted or moved back.
- Disabled automatic migration during login, single-module cloud synchronization, and whole-cloud synchronization. Whole-cloud downloads now restore each of the seven module partitions as-is.
- The Plan editor can move plans only to Work, Language, Organize, Results, and Future. Memo is no longer a selectable target, and the underlying move function rejects it as well.
- All other modules remain independent, with no cross-module move entry points. Global search, in-module management, backup, and synchronization remain available.
- No business data structure, LocalStorage key, JSON backup format, or Supabase database schema changes. Existing migration markers and source metadata are left intact.
- Updated all three changelogs, module-isolation validation, app version, and Service Worker cache.

# V10.32 · More Editing Space for Plan Notes — 2026-11-15

- Moved the optional Notes field between Plan Name and Plan Period, matching the workflow where the plan structure is stable and its internal content is updated over time.
- The note editor now starts at approximately 10 lines and has more vertical space. Longer forms can scroll within the dialog, and the textarea remains manually resizable.
- Preserved the existing note field, 500-character limit, save/load behavior, synchronization, and backup compatibility. No business data structure, LocalStorage key, or Supabase database schema changes.
- Updated Chinese, English, and Japanese changelogs, static acceptance checks, app version, and Service Worker cache.

# V10.31 · Plan Star Navigation Order Fix — 2026-11-12

- Plan star statistics now include all seven periods: Daily, Daily Random, Weekly, Weekly Random, Monthly, Monthly Random, and Yearly.
- Selecting a star searches periods strictly in that order. Within the first period containing a matching open task, it selects the first match according to the current sort order; it does not choose randomly.
- Search and category filters are cleared, the matching period and page are opened, and the target task is highlighted. A clear notice appears if no match is found.
- Star statistics and navigation in the other five modules remain unchanged. No business data, LocalStorage keys, JSON backup format, or Supabase database schema is changed.
- Updated Chinese, English, and Japanese changelogs, regression tests, app version, and Service Worker cache.

# V10.30 · Star Statistics for Five Modules — 2026-11-12

- Added independent one-to-five-star statistics to Work, Foreign Language Learning, Organize, Results, and Future. Each module shows task counts and each priority's share of that module's open tasks.
- Selecting a star clears the current search and category filters, adjusts pagination, and locates a matching open task within the same module. Statistics never mix records across modules.
- Statistics refresh after task creation, deletion, priority changes, completion, and archiving. The existing Plan statistics remain unchanged; completed, archived, and Trash records are excluded; Memo has no star statistics.
- Updated multilingual copy, static acceptance checks, app version, and Service Worker cache. No business data structure, LocalStorage key, JSON backup format, or Supabase database schema changed.

# V10.29 · Memo Module and Automatic One-Star Migration — 2026-11-12

- Added an independent Memo module with its own categories, local storage, pagination, search/filter/sort, archive, trash, JSON backup, PDF export, and Supabase sync.
- On first upgrade, all 1-star records in the six existing modules are moved automatically to Memo, including archived records. Titles, notes, reference URLs, priority, reminders, completion state, archive state, categories, and source module are preserved. Original Plan periods are retained as source metadata.
- Successfully moved records and their completion entries are removed from the source modules. 2–5-star records remain unchanged. Trash items are neither restored nor migrated. Local and cloud migration markers prevent repeated moves.
- Existing cloud JSON snapshots are migrated automatically after sign-in through the existing Supabase RPC. No SQL table or RPC schema changes are required. Full backup and seven-module sync now include Memo.
- Added migration regression tests and updated Chinese, English, Japanese copy and the Service Worker cache.

# V10.28 · Pagination Across All Modules — 2026-11-11

- Added consistent pagination to all six modules: Plan, Work, Foreign Language Learning, Organize, Results, and Future.
- Each page displays 10 records with Previous, Next, and numbered page controls. Up to five nearby page numbers are shown at a time.
- Each Plan period (Daily, Daily Random, Weekly, Weekly Random, Monthly, Monthly Random, Yearly) keeps its own page position. Other modules keep page positions independently by category.
- Search, category filtering, and sorting return the current view to page 1. Page numbers are automatically clamped when the result count decreases.
- Progress statistics, search, filtering, sorting, PDF export, and existing data storage remain unchanged. Pagination only changes which records are rendered in the list.

# V10.27 · Move Plans to Results and Future — 2026-11-10

- Added **Results** and **Future** as destinations in “Move to another module”; existing Work, Organize, and Foreign Language Learning destinations remain unchanged.
- Moving remains one-way from Plan to the other five modules. The source plan is removed, and the destination receives an incomplete item using that module’s own default category.
- Updated English and Japanese translations. No module data structure, LocalStorage key, JSON backup format, or cloud-sync rule changed.

# V10.26 · Clear Sync Status When Cancelled — 2026-11-09

- For single-module and six-module uploads/downloads, choosing **No** in the timestamp confirmation immediately clears the status text generated by that operation. No stale “reading/checking” or duplicate status remains.
- Choosing **Yes** preserves the existing sync flow, second cloud-snapshot check, and success/error messages.
- UI-only change; business data, LocalStorage keys, JSON backup format, Supabase RPCs, and database schema are unchanged.

# V10.25 · Cloud Sync Overwrite Protection — 2026-11-09

- Added pre-sync timestamp checks to single-module and six-module uploads/downloads. The confirmation prompt shows the latest local and cloud timestamps and which side is newer.
- Upload/download proceeds only after explicit confirmation. Cancelling leaves business data unchanged; missing timestamps are clearly reported as inconclusive.
- Re-fetches the cloud snapshot after confirmation. If cloud data changed while the prompt was open, the operation is cancelled and the user is asked to review the latest timestamps.
- Added a separate local sync metadata key, `personal-planner:sync-meta:v1`. Cloud metadata is stored in the snapshot's reserved `_syncMeta` field; `planner_get_data` returns the database update time and per-module timestamps.
- Preserves all six business storage keys, `schemaVersion: 1`, JSON backup formats, module partitions, and existing RPC parameters. The database update replaces only the existing `planner_get_data` function; no table schema changes.
- Updated Chinese, English, and Japanese text, the Service Worker cache, and V10.25 acceptance documentation.

## V10.24 · results_and_future_modules — 2026-11-09
- Added **Results** and **Future** after the original Plan, Work, Language Learning, and Organize modules. The six-module order is fixed.
- Both modules reuse the existing record-management features: quick add, edit, completion status, priority, search, filtering, sorting, category management, archive, trash, undo, PDF export, and independent JSON backup/restore.
- Results categories: Exam Results, Certifications, Learning Achievements, Other. Future categories: Short-term Goals, Mid-term Goals, Long-term Goals, Life Aspirations, Other. Categories remain user-manageable.
- Added independent local storage keys `personal-results:v1` and `personal-future:v1`. Existing four keys, `schemaVersion: 1`, existing module data, and backup formats remain unchanged.
- Added `results` and `future` Supabase partitions. Whole-cloud sync now covers six modules. Legacy four-module cloud snapshots remain downloadable; absent new partitions initialize as empty data without overwriting other modules.
- Global search now includes all six modules. Added Chinese, English, and Japanese UI text and coordinated module colors. Updated the Service Worker cache.
- No SQL migration is required. Validate local isolation, backup isolation, cloud partition compatibility, and responsive navigation before deployment.

## V10.23 · Dark Theme and Period Colors — 2026-11-05

- Distinguished Plan periods by color: Daily, Weekly, Monthly and Yearly use blue; Daily Random, Weekly Random and Monthly Random use orange. Period order, navigation behavior and business data remain unchanged.
- Added a global black/white theme switch. Dark theme is the default; the light theme preserves the existing appearance. Dark mode adjusts the main backgrounds, text, cards, dialogs, inputs, buttons, borders and module navigation.
- The theme switch is available in the shared top area across all four modules. The selection is stored separately under `personal-planner:theme:v1` and restored on the next visit.
- Updated Chinese, English and Japanese labels, the Service Worker cache and static acceptance checks.
- No changes to the four business storage keys, `schemaVersion`, plan data structure, JSON backup format or Supabase RPC/database schema.

## V10.22 · Global Search — 2026-11-05

- Upgraded search to a global search across Plan, Work, Foreign Language Learning and Organize, available from any module.
- Plan search order is Daily → Daily Random → Weekly → Weekly Random → Monthly → Monthly Random → Yearly, followed by Work, Foreign Language Learning and Organize.
- Searches item titles, notes and reference websites. Completed items are included; archived and Trash items are excluded. The current category filter does not restrict global search.
- On a match, switches to the target module and plan period, then scrolls to and briefly highlights the first match according to the current sort order. No result list or previous/next navigation is added.
- Search runs with Enter or the Search button. If no item matches, a message is shown and the current page position is retained. Updated Chinese, English and Japanese text and the Service Worker cache.
- No business LocalStorage keys, schemaVersion, JSON backup format, Supabase RPC or database schema changes.

## V10.21 · Plan-to-Module Move — 2026-11-05

- Added a one-way move action when editing an existing item in Plan. Items can move to Work, Organize or Foreign Language Learning.
- After a successful move, the original Plan record is removed and a new item is created in the destination module. Title, notes, reference URL and priority are retained.
- The destination item starts incomplete / pending and uses the destination module's default category. Plan period, reminder date, temporary-cycle metadata and completion state are not carried over.
- Only Plan → one of the other three modules is supported. No reverse-move action is exposed in Work, Organize or Foreign Language Learning.
- Cross-module persistence writes the destination first and then removes the source. If source persistence fails, the destination write is rolled back to avoid losing the original plan on an ordinary save failure.
- Updated Chinese, English and Japanese UI text, static acceptance checks and the Service Worker cache. No business storage keys, schemaVersion, JSON backup format or Supabase database schema changed.

## V10.20 · Full JSON Backup and Module Colors — 2026-11-04

- Added a single full JSON export for Plan, Work, Foreign Language Learning and Organize, including all business data supported by each module's existing backup format: categories, records, completion state, archives and Trash.
- The full backup has its own `backupType: full`, format version and export timestamp; each module retains its `moduleType`. Export is cancelled if any module cannot be read or validated, preventing incomplete files.
- Existing per-module JSON export and import remain unchanged. No full import, runtime-log/system-settings export, or cloud access was added.
- Added distinct soft blue, green, purple and orange backgrounds to the four module buttons without changing their actions, order, dimensions or other UI.
- Updated Chinese/English/Japanese translations and the Service Worker cache. No business LocalStorage keys, data schema, single-module backup format, Supabase RPC or database schema changed.

## V10.19 · Data, Cloud Tracing and Health Check — 2026-11-04

- Added START / END / FAILED tracing for Supabase RPC requests. Only endpoint path, HTTP method and status are logged; credentials, request bodies and cloud business data are excluded.
- Added step tracing for whole-module upload snapshots, whole-cloud download validation, local persistence and rollback. Single-module and whole-cloud sync failures now emit explicit ERROR events.
- Added an in-app System Health Check for all four local data partitions, runtime-log IndexedDB read/write, core initialization, Service Worker, Supabase read-only connectivity and the Pages deployment corresponding to the current main commit.
- Health checks only read business data. Signed-out and network/API-unavailable states are reported as Not Checked rather than failures. Results and timestamps are shown in the app and recorded locally.
- No changes to business LocalStorage keys, schemaVersion, JSON backup format, Supabase RPC/database contract or sign-in flow. Runtime logs remain local-only.
- Updated the Service Worker cache and added Phase 4 acceptance documentation.

## V10.18 · Business Operation Tracing — 2026-11-04

- Added important-operation tracing across Plan, Work, Language and Organizer; each trace is tagged with the active module.
- Covered module switching, local initialization/read, state persistence, shared state commits, quick add, create/edit dialogs, delete/bulk delete, archive, completion/work-status changes, Trash restore/cleanup, undo, category create/update/delete and related-item migration, JSON backup export/validation, and notification permission requests.
- Added START → END SUCCESS/NO_CHANGE or FAILED records. Nested synchronous operations share an Execution ID and include span/parent-span relationships and duration.
- Instrumentation wraps existing functions without changing their business logic, return values, data schema, confirmation flow or failure handling. If the logger is unavailable, original functions run normally.
- DEBUG remains off by default. Function arguments, full business records, passwords and cloud credentials are not logged. Dedicated cloud data-transfer tracing remains in Phase 4.
- Updated the Service Worker cache version.

## V10.17 · Runtime Log Viewer — 2026-11-04

- Added an in-app Runtime Logs entry so users can inspect locally stored logs without browser developer tools.
- Added overview counts for total logs, ERROR, WARN, latest error time, and IndexedDB/in-memory storage status.
- Added filters for level, module and date range, plus keyword search across feature, function, message and error text.
- Added a detail view with redacted fields, error information, Execution ID, span relationships, duration and the complete trace for the selected execution.
- Added JSON/CSV export of the current filtered result, manual refresh, clear-all with confirmation, and a DEBUG toggle (off by default).
- Added Chinese, English and Japanese UI translations and responsive mobile layout. Logs remain local to IndexedDB, are retained for 30 days, and are never uploaded.
- No changes to four-module business data, JSON backup format, Supabase RPC or database schema.

## V10.16 · runtime_logging_foundation — 2026-11-04

- Added a standalone runtime logger module using IndexedDB, isolated from the four business modules' LocalStorage data.
- Added ERROR, WARN, INFO and DEBUG levels; DEBUG is disabled by default.
- Added a unified record format and START / END / FAILED / CANCELLED tracing API with Execution IDs, spans, duration and parent-call linkage.
- Added 30-day retention cleanup, an approximately 10,000-entry capacity guard, sensitive-field redaction and bounded in-memory fallback. Logging failures do not block app startup.
- Added baseline capture for uncaught window errors and unhandled Promise rejections.
- Added the final specification at `docs/runtime_logging_V1.0_final_spec.md`.
- This phase delivers the logging foundation. The in-app viewer, business-function instrumentation, health checks and dedicated acceptance tests are scheduled for later phases.
- Updated the Service Worker cache version. No changes to business data schemas, backup formats or Supabase database structure.

## V10.15 · Whole-Module Cloud Sync — 2026-11-04

- Added one-click upload and download for all four modules: Plan, Work, Foreign Language Learning, and Organize. Existing per-module sync remains unchanged.
- Whole upload validates all four local storage partitions and submits one complete JSONB snapshot through the existing `planner_put_data` RPC; no database migration is required.
- Whole download reads and validates all four cloud partitions before asking for confirmation, then fully replaces the corresponding local partitions without merging. Missing or invalid partitions abort before local writes.
- If local writes fail, the app attempts to restore the four previous storage values. Successful restore refreshes the active module and clears its undo snapshot.
- Updated the service-worker cache version.

## V10.14 · Four-Module Management — 2026-11-04

- Added executable regression tests for legacy Plan category migration, covering active/archived/Trash records, field preservation, category order, idempotence and source immutability; failed persistence does not commit the migrated state.

- Fixed home-module order: Plans → Work → Foreign Language Learning → Organize. All modules reuse the existing UI and management actions while keeping their data independent.
- Work categories: To Do, In Progress, Completed, Work Log, Meetings, Other. Categories remain separate from the Work task-status field (To Do / In Progress / Completed), which stays synchronized with the completion control.
- Foreign Language Learning categories: English, German, Russian, Japanese, Other. Norwegian is intentionally excluded. The first release uses the existing general record workflow, not a dedicated flashcard or spaced-repetition system.
- Removed Work from Plan categories. Existing Plan records in the Work category—including archived and Trash records—are moved to the fixed, non-editable/non-deletable Uncategorized category without changing other fields.
- Added independent local storage, categories, archive, Trash, and JSON `moduleType` backups for all four modules. Legacy Plan backups without `moduleType` remain supported.
- Extended the existing Supabase JSON snapshot with `work` and `language` partitions while preserving the legacy `organizer` partition. Module-specific upload/download does not overwrite other modules; no SQL migration is required.
- Retained Chinese, English, Japanese, PDF export, undo, category management, and PWA support. The app remembers the last active module and updates its service-worker cache.

## V10.13 · Independent Organization Module — 2026-11-03

- Added an **Organize** entry beside **Plans** on the home screen. Both modules run in the same app and reuse the existing UI and business logic.
- Reused create, edit, delete, quick add, search, filtering, sorting, category management, archive, Trash, undo, JSON backup/restore and PWA behavior.
- Added five initial organization categories in order: Books, Electronics, Software/Apps, Websites and Other. New items default to Books. Categories remain user-manageable; deleting a used category requires moving its items first.
- Organization content, categories, completion state, archive and Trash use the separate local storage key `personal-organizer:v1`. Plans retain `personal-planner:v1`; the two modules do not overwrite each other's local business data.
- Organization uses one flat list rather than plan periods. Shared item fields include title, notes, reference URL, priority, reminder and category.
- JSON exports include `moduleType`; backups are module-specific and cannot be imported into the other module by mistake.
- Added an `organizer` partition to the existing Supabase JSON snapshot. Upload reads and merges the cloud snapshot before updating only the active module; download restores only the active module. Legacy plan-only snapshots remain supported.
- Existing Supabase RPC and database schema are unchanged; the root planner fields continue to satisfy current validation. No SQL migration; planner schemaVersion remains 1.
- Updated Chinese, English and Japanese UI strings, PWA cache and V10.13 requirements, acceptance, impact, technical, deployment and delivery documentation.

## V10.12 · Custom Category Management — 2026-11-03

- Added category management for adding, renaming and deleting categories while retaining the original seven categories and order.
- New and quick-added plans default to the first category. Forms and filters refresh when categories change.
- Names must be non-empty, no longer than 30 characters, and unique case-insensitively. At least one category must remain.
- Renaming updates active, archived and Trash plans.
- Deleting a category in use requires a destination. Plans are moved in one transaction before deletion; cancellation or save failure leaves data unchanged, and deletion can be undone.
- Categories sync through local storage, JSON backup/restore and Supabase snapshots. Older data uses the original categories. schemaVersion: 1 remains unchanged; no SQL migration.
- Updated Chinese, English and Japanese UI, PWA cache and V10.12 specifications, acceptance, impact and delivery documents.

## V10.11 · Multilingual UI — 2026-11-03
- Added a standalone i18n module for Simplified Chinese, English and Japanese. Chinese is the first-use default; language changes apply immediately and persist in a separate browser setting.
- Added language selectors to the sign-in screen and app header. System UI, dialogs, feedback, sync, date/time, notifications, PDF export and release history follow the selected language.
- User-entered plan titles, notes, URLs and usernames remain unchanged. Internal category and period values remain compatible.
- Added localized release history files while preserving all historical version entries.
- No change to plan schema, JSON backup format, Supabase structure or save logic; no database migration required.

## V10.10 · Star Dashboard and Task Jump — 2026-11-03
- Added a home summary of incomplete tasks by 1–5 stars across daily, weekly, monthly and yearly plans.
- Selecting a non-zero star opens the period with the most matching tasks, clears search/category filters, and highlights the first matching task.
- Completed, archived and random temporary plans are excluded. No task data is modified.

## V10.9 · Priority Sorting — 2026-11-03
- Made priority sorting the default: incomplete tasks first, then 5 to 1 stars, with stable order for ties.
- Preserved other sort modes and stored the user's sort preference separately in the browser.

## V10.8 · Release History and Deployment Status — 2026-11-03
- Added a version history dialog and GitHub Pages deployment status check against the current main commit SHA.

## V10.7 · Quick Add Plan — 2026-11-02
- Added quick creation of today's plan with transactional save behavior.

## V10.6 · Save Consistency — 2026-11-02
- Persist candidate state before updating UI; save failures retain the original state.

## V10.5 · Five-Star Priority — 2026-11-02
- Expanded priorities to five levels while preserving existing values and backups.

## V10.4 · PDF Export — 2026-11-01
- Added print-ready PDF export for the currently visible plans.

## V10.3 · Reference Website — 2026-11-01
- Added an optional reference URL to plans.

## V10.2 · Remove Login Lockout — 2026-11-01
- Removed the app-level login lockout behavior.

## V10.1 · Trash, Undo and Archive Fixes — 2026-11-01
- Fixed trash, undo and archive workflows.

## V10 · Trash, Undo and Archive — 2026-11-01
- Added trash retention, restore, undo and archive management.

## V9 · Database Authentication — 2026-10-29
- Added database-backed account authentication.

## V8 · Access Gate — 2026-10-29
- Added the sign-in gate.

## V7 · Cloud Sync — 2026-10-29
- Added manual cloud upload and download.

## V6 · Reminders — 2026-10-28
- Added browser reminders for plans.

## V5 · Bulk Clear Controls — 2026-10-28
- Added bulk clearing controls for the current period.

## V4 · Random Temporary Plans — 2026-10-28
- Added daily, weekly and monthly temporary plans.

## V3 · Priority Stars — 2026-10-28
- Added priority star ratings.

## V2 · Categories, Search and Sort — 2026-10-28
- Added categories, keyword search and sorting.

## V1 · JSON Backup — 2026-10-28
- Added JSON export and import.

## V0 · First Version — 2026-10-28
- Initial planner release.
