// Page tests of AI Management, in the order in which they run.
import { tests as dataTests } from './ai-data.page.js';
import { tests as editTests } from './ai-edit.page.js';
import { tests as listTests } from './ai-list.page.js';
import { tests as twoPagesTests } from './ai-two-pages.page.js';

export const tests = { ...editTests, ...listTests, ...dataTests, ...twoPagesTests };
