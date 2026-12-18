import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import test from 'node:test';
import assert from 'node:assert/strict';

const theme = readFileSync(new URL('../docs/theme.js', import.meta.url), 'utf8');
function start({saved, dark = false, blocked = false} = {}) {
  const docEvents = {}, winEvents = {}, systemEvents = {}, dataset = {}, controls = [{}, {}];
  let stored = saved ?? null;
  const system = {matches: dark, addEventListener: (name, fn) => { systemEvents[name] = fn; }};
  const document = {
    documentElement: {dataset}, querySelectorAll: () => controls,
    addEventListener: (name, fn) => { docEvents[name] = fn; }
  };
  const localStorage = {
    getItem(key) { assert.equal(key, 'resignation-king-theme'); if (blocked) throw Error(); return stored; },
    setItem(key, value) { assert.equal(key, 'resignation-king-theme'); if (blocked) throw Error(); stored = value; }
  };
  const window = {matchMedia: (query) => {
    assert.equal(query, '(prefers-color-scheme: dark)'); return system;
  }, addEventListener: (name, fn) => { winEvents[name] = fn; }};
  runInNewContext(theme, {window, document, localStorage});
  docEvents.DOMContentLoaded();
  const choice = (value) => docEvents.change({target: {value, matches: (q) => q === 'select[data-theme-choice]'}});
  return {dataset, controls, choice, stored: () => stored,
    skin(value) { dataset.skin = value; docEvents.skinchange(); },
    changeOS(d) { system.matches = d; systemEvents.change(); },
    sync(value) { winEvents.storage({key: 'resignation-king-theme', newValue: value}); }};
}
test('systems start in their own theme and live-change in system mode', () => {
  const x = start({dark: true});
  assert.equal(x.dataset.theme, 'dark');
  assert.deepEqual(x.controls.map(c => c.value), ['system', 'system']);
  x.changeOS(false);
  assert.equal(x.dataset.theme, 'light');
});
test('explicit settings override operating system and persist across reload', () => {
  const x = start({dark: true});
  x.choice('light');
  assert.equal(x.dataset.theme, 'light');
  assert.equal(x.stored(), 'light');
  x.changeOS(true);
  assert.equal(x.dataset.theme, 'light');
  const y = start({saved: x.stored(), dark: true});
  assert.equal(y.dataset.theme, 'light');
  y.choice('dark');
  y.changeOS(false);
  assert.equal(y.dataset.theme, 'dark');
  y.choice('system');
  assert.equal(y.dataset.theme, 'light');
});
test('game-menu and header controls mirror same-tab and cross-tab changes', () => {
  const x = start();
  x.choice('dark');
  assert.deepEqual(x.controls.map(c => c.value), ['dark', 'dark']);
  x.sync('light');
  assert.deepEqual(x.controls.map(c => c.value), ['light', 'light']);
  assert.equal(x.dataset.theme,'light');
});
test('invalid preferences and blocked storage remain usable', () => {
  const x = start({saved: 'garbage', dark: true});
  assert.equal(x.dataset.theme, 'dark');
  const y = start({blocked: true});
  y.choice('dark');
  assert.equal(y.dataset.theme, 'dark');
});
test('sheet stays light without overwriting the classic preference', () => {
  const x = start({saved: 'dark', dark: true});
  x.skin('sheet');
  assert.equal(x.dataset.theme, 'light');
  assert.equal(x.stored(), 'dark');
  x.skin('classic');
  assert.equal(x.dataset.theme, 'dark');
  x.skin('sheet');
  x.sync('system');
  x.changeOS(false);
  x.changeOS(true);
  assert.equal(x.dataset.theme, 'light');
  x.skin('classic');
  assert.equal(x.dataset.theme, 'dark');
});
