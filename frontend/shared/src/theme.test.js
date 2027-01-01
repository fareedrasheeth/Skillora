import assert from 'node:assert/strict';
import test from 'node:test';
import { getTheme } from './theme.js';

function relativeLuminance(color) {
  const [red, green, blue] = color.slice(1).match(/.{2}/g).map((channel) => {
    const value = Number.parseInt(channel, 16) / 255;
    return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
}

function contrastRatio(foreground, background) {
  const foregroundLuminance = relativeLuminance(foreground);
  const backgroundLuminance = relativeLuminance(background);
  return (Math.max(foregroundLuminance, backgroundLuminance) + 0.05)
    / (Math.min(foregroundLuminance, backgroundLuminance) + 0.05);
}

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

test('Work theme text and status colors meet WCAG AA contrast in both modes', () => {
  for (const mode of ['light', 'dark']) {
    const theme = getTheme('work', mode);
    for (const token of ['primarySurface', 'infoSurface', 'successSurface', 'warningSurface', 'dangerSurface']) {
      assert.ok(theme[token], `work/${mode} is missing ${token}`);
    }

    for (const foreground of ['text', 'textMuted', 'primary', 'success', 'warning', 'danger']) {
      for (const background of ['background', 'surface', 'surfaceMuted']) {
        const ratio = contrastRatio(theme[foreground], theme[background]);
        assert.ok(
          ratio >= 4.5,
          `work/${mode}: ${foreground} on ${background} is ${ratio.toFixed(2)}:1`,
        );
      }
    }

    assert.ok(contrastRatio(theme.onPrimary, theme.primary) >= 4.5);
    for (const [foreground, background] of [
      ['primary', 'primarySurface'],
      ['info', 'infoSurface'],
      ['success', 'successSurface'],
      ['warning', 'warningSurface'],
      ['danger', 'dangerSurface'],
    ]) {
      const ratio = contrastRatio(theme[foreground], theme[background]);
      assert.ok(
        ratio >= 4.5,
        `work/${mode}: ${foreground} on ${background} is ${ratio.toFixed(2)}:1`,
      );
    }
  }
});

test('unknown theme modes fail explicitly', () => {
  assert.throws(() => getTheme('unknown', 'light'), RangeError);
  assert.throws(() => getTheme('customer', 'auto'), RangeError);
});
