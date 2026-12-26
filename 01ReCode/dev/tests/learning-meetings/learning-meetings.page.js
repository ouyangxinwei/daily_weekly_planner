// Page tests of Learning Meetings, in the order in which they run.
import { tests as dataTests } from './meetings-data.page.js';
import { tests as editTests } from './meetings-edit.page.js';
import { tests as navigationTests } from './meetings-navigation.page.js';

export const tests = { ...editTests, ...dataTests, ...navigationTests };
