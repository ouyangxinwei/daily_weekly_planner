// The start steps: a feature that fails to load does not stop the others.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { runSteps } from '../../src/platform/startup-steps.js';

const run = (name, load) => load();
function start(steps) {
  const loaded = [];
  const list = steps.map(([name, label, fails]) => ({
    name,
    label,
    load: async () => {
      if (fails) throw new Error(name + ' is missing');
      loaded.push(name);
    }
  }));
  return { loaded, result: runSteps(list, run) };
}

test('without failures every step runs in order', async () => {
  const { loaded, result } = start([['core'], ['weather', '天气']]);
  assert.deepEqual(await result, []);
  assert.deepEqual(loaded, ['core', 'weather']);
});

test('a failed feature is reported and the next steps still run', async () => {
  const { loaded, result } = start([['core'], ['weather', '天气', true], ['diary', '开发日记'], ['stock', '美股行情', true], ['entry']]);
  assert.deepEqual((await result).map(step => step.label), ['天气', '美股行情']);
  assert.deepEqual(loaded, ['core', 'diary', 'entry']);
});

test('a failed needed step stops the start', async () => {
  const { loaded, result } = start([['core', undefined, true], ['weather', '天气']]);
  await assert.rejects(result, /core is missing/);
  assert.deepEqual(loaded, []);
});
