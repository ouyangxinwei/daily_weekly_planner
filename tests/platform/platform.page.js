// Page tests of the platform layer, in the order in which they run.
import { tests as startTests } from './platform-start.page.js';
import { tests as loginTests } from './platform-login.page.js';
import { tests as logTests } from './platform-logs.page.js';
import { tests as offlineTests } from './platform-offline.page.js';

export const tests = { ...startTests, ...loginTests, ...logTests, ...offlineTests };
