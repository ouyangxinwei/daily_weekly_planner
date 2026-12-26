// Checks for the page tests. A failed check stops the test and shows what was found.
const show = value => { const text = JSON.stringify(value) ?? String(value); return text.length > 300 ? text.slice(0, 300) + '…' : text; };

export function check(condition, what, found) {
  if (!condition) throw new Error(what + (found === undefined ? '' : '\n    found: ' + show(found)));
}
export const equal = (found, expected, what) => check(JSON.stringify(found) === JSON.stringify(expected), what + ' (expected ' + show(expected) + ')', found);
export const contains = (text, part, what) => check(part instanceof RegExp ? part.test(text) : String(text).includes(part), what, text);
export const noErrors = app => equal(app.errors, [], 'no script errors');
