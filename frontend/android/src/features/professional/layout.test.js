import assert from 'node:assert/strict';
import test from 'node:test';
import { getProfessionalScreenLayout } from './layout.js';

test('screen content fits documented mobile and tablet widths', () => {
  const mobile = getProfessionalScreenLayout(360);
  const compactTablet = getProfessionalScreenLayout(600);
  const tablet = getProfessionalScreenLayout(768);
  const wideTablet = getProfessionalScreenLayout(1024);

  assert.equal(360 - mobile.horizontalPadding * 2, 320);
  assert.equal(600 - compactTablet.horizontalPadding * 2, 544);
  assert.equal(tablet.maxWidth - tablet.horizontalPadding * 2, 656);
  assert.equal(wideTablet.maxWidth, 720);
});

test('larger text scale reduces gutters and reserves room above bottom navigation', () => {
  const defaultText = getProfessionalScreenLayout(360, 1);
  const enlargedText = getProfessionalScreenLayout(360, 1.5);
  const tabletText = getProfessionalScreenLayout(600, 1.3);

  assert.equal(enlargedText.horizontalPadding, 12);
  assert.ok(enlargedText.footerPadding > defaultText.footerPadding);
  assert.equal(tabletText.horizontalPadding, 24);
});
