import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ACCESSIBILITY,
  CUSTOMER_DARK,
  CUSTOMER_LIGHT,
  GRID,
  MOTION,
  RADII,
  SPACING,
  TYPOGRAPHY,
  VIEWPORT,
  getCustomerTheme,
  getGridColumnWidth,
  getMotionDuration,
  getTouchHitSlop,
} from './theme.js';

function relativeLuminance(hex) {
  const clean = hex.replace('#', '');
  const r = parseInt(clean.slice(0, 2), 16) / 255;
  const g = parseInt(clean.slice(2, 4), 16) / 255;
  const b = parseInt(clean.slice(4, 6), 16) / 255;
  const toLinear = (c) =>
    c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
  return 0.2126 * toLinear(r) + 0.7152 * toLinear(g) + 0.0722 * toLinear(b);
}

function contrastRatio(hexA, hexB) {
  const l1 = relativeLuminance(hexA);
  const l2 = relativeLuminance(hexB);
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return (lighter + 0.05) / (darker + 0.05);
}

test('Customer light and dark palettes resolve violet and coral tokens', () => {
  assert.equal(getCustomerTheme('light'), CUSTOMER_LIGHT);
  assert.equal(getCustomerTheme('dark'), CUSTOMER_DARK);
  assert.equal(CUSTOMER_LIGHT.accent, '#6336DA');
  assert.equal(CUSTOMER_LIGHT.pop, '#FF806F');
  assert.equal(CUSTOMER_DARK.accent, '#BBA7FF');
  assert.equal(CUSTOMER_DARK.pop, '#FF9687');
});

test('Primary ink text contrast exceeds 15:1 on paper surface in Customer light and dark', () => {
  const lightContrast = contrastRatio(CUSTOMER_LIGHT.ink, CUSTOMER_LIGHT.paper);
  const darkContrast = contrastRatio(CUSTOMER_DARK.ink, CUSTOMER_DARK.paper);
  assert.ok(
    lightContrast > ACCESSIBILITY.minPrimaryContrastRatio,
    `Expected light contrast > 15, got ${lightContrast.toFixed(2)}`
  );
  assert.ok(
    darkContrast > ACCESSIBILITY.minPrimaryContrastRatio,
    `Expected dark contrast > 15, got ${darkContrast.toFixed(2)}`
  );
});

test('Viewport, 4-column grid, spacing, radii, and typography follow Section 1 standards', () => {
  assert.deepEqual(VIEWPORT, { width: 390, height: 844 });
  assert.equal(GRID.sideMargin, 20);
  assert.equal(GRID.columns, 4);
  assert.equal(getGridColumnWidth(390), (390 - 40 - 36) / 4);
  assert.equal(SPACING.base, 4);
  assert.equal(RADII.control, 12);
  assert.equal(RADII.surface, 16);
  assert.equal(TYPOGRAPHY.h1.fontFamily, 'PlusJakartaSans_800ExtraBold');
  assert.equal(TYPOGRAPHY.body.fontFamily, 'DMSans_400Regular');
});

test('Motion and 48dp touch target helpers respect accessibility rules', () => {
  assert.equal(MOTION.pressMs, 100);
  assert.equal(MOTION.transitionMs, 160);
  assert.equal(MOTION.toastAutoDismissMs, 2600);
  assert.equal(getMotionDuration(MOTION.transitionMs, false), 160);
  assert.equal(getMotionDuration(MOTION.transitionMs, true), 0);

  const hitSlop = getTouchHitSlop(24, 24);
  assert.deepEqual(hitSlop, { top: 12, bottom: 12, left: 12, right: 12 });
  assert.deepEqual(getTouchHitSlop(48, 52), { top: 0, bottom: 0, left: 0, right: 0 });
});
