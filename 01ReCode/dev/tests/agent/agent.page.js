// Page tests of the Agent module, in the order in which they run.
import { tests as connectionTests } from './agent-connection.page.js';
import { tests as runTests } from './agent-runs.page.js';
import { tests as displayTests } from './agent-display.page.js';

export const tests = { ...connectionTests, ...runTests, ...displayTests };
