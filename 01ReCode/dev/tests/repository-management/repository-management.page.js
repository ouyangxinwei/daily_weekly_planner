// Page tests of Repository Management, in the order in which they run.
import { tests as accessTests } from './repository-access.page.js';
import { tests as editTests } from './repository-edit.page.js';
import { tests as importTests } from './repository-import.page.js';
import { tests as twoPagesTests } from './repository-two-pages.page.js';

export const tests = { ...accessTests, ...editTests, ...importTests, ...twoPagesTests };
