import '../platform/i18n.js';
import { initProjectHubPage } from './project-hub-page.js';

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initProjectHubPage, { once: true });
} else {
  initProjectHubPage();
}