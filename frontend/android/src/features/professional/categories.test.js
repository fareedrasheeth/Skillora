import assert from 'node:assert/strict';
import test from 'node:test';
import {
  professionalCategories,
  searchProfessionalCategories,
} from './categories.js';

test('category search ignores case and matches category names', () => {
  assert.deepEqual(
    searchProfessionalCategories(professionalCategories, 'ELECTRICAL')
      .map((category) => category.id),
    ['electrical'],
  );
});

test('category search matches descriptions and returns no results when unmatched', () => {
  assert.deepEqual(
    searchProfessionalCategories(professionalCategories, 'drainage')
      .map((category) => category.id),
    ['plumbing'],
  );
  assert.deepEqual(searchProfessionalCategories(professionalCategories, 'not a trade'), []);
});
