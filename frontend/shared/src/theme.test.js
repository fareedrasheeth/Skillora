import assert from 'node:assert/strict';
import test from 'node:test';
import { getTheme } from './theme.js';

test('theme tokens provide both modes for customer and work experiences', () => {
  for (const experience of ['customer', 'work']) {
    for (const mode of ['light', 'dark']) {
      const theme = getTheme(experience, mode);
      assert.ok(theme.background);
      assert.ok(theme.surface);
      assert.ok(theme.text);
      assert.ok(theme.primary);
    }
  }
});

test('unknown theme modes fail explicitly', () => {
  assert.throws(() => getTheme('unknown', 'light'), RangeError);
  assert.throws(() => getTheme('customer', 'auto'), RangeError);
});
