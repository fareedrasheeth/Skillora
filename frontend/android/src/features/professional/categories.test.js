import assert from 'node:assert/strict';
import test from 'node:test';
import {
  createCategoriesApi,
  normalizeServiceCategoriesResponse,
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

test('normalizeServiceCategoriesResponse normalizes array and paged responses safely', () => {
  assert.deepEqual(
    normalizeServiceCategoriesResponse({
      items: [
        { id: 'cat-ac-repair', slug: 'ac-repair', name: ' AC repair ', exploreTitle: 'Cooling & ventilation' },
        { id: '', name: 'Invalid' },
      ],
    }),
    [
      {
        id: 'cat-ac-repair',
        slug: 'ac-repair',
        name: 'AC repair',
        description: 'Cooling & ventilation',
      },
    ],
  );
});

test('createCategoriesApi requests service-categories with skipAuth', async () => {
  const calls = [];
  const api = createCategoriesApi({
    get: (...args) => {
      calls.push(args);
      return Promise.resolve([]);
    },
  });

  await api.list({ signal: 'sig-cat' });
  assert.deepEqual(calls, [
    ['service-categories', { skipAuth: true, signal: 'sig-cat' }],
  ]);
});
