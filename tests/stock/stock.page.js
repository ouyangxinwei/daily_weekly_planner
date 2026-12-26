// Page tests of the Stock module, in the order in which they run.
import { tests as errorTests } from './stock-errors.page.js';
import { tests as refreshTests } from './stock-refresh.page.js';
import { tests as viewTests } from './stock-views.page.js';

export const tests = { ...refreshTests, ...errorTests, ...viewTests };
