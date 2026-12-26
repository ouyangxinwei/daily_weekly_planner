// Page tests of Language Learning, in the order in which they run.
import { tests as contentTests } from './language-content.page.js';
import { tests as dataTests } from './language-data.page.js';
import { tests as studyTests } from './language-study.page.js';
import { tests as toeicTests } from './language-toeic.page.js';

export const tests = { ...contentTests, ...studyTests, ...toeicTests, ...dataTests };
