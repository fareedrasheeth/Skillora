import test from 'node:test';
import assert from 'node:assert/strict';
import {
  REC06_MAX_RESULTS,
  SEEDED_PROFESSIONALS,
  createCustomerDiscoveryApi,
  findCategoryBySlugOrName,
  rankProvidersRec06,
} from './customerDiscovery.js';
import {
  RECOMMENDATIONS_UNAVAILABLE_CODE,
  createApiClient,
} from './apiClient.js';

test('AT-25 REC-06 ranks active verified providers by rating DESC, reviews DESC, ID ASC, unrated last, max 10', () => {
  const fixtures = [
    {
      id: 'pro-b',
      name: 'B Rated Tie',
      categoryId: 'cat-ac-repair',
      areas: ['Nugegoda'],
      active: true,
      verified: true,
      averageRating: 4.8,
      reviewCount: 50,
      availableToday: true,
    },
    {
      id: 'pro-a',
      name: 'A Rated Tie',
      categoryId: 'cat-ac-repair',
      areas: ['Nugegoda'],
      active: true,
      verified: true,
      averageRating: 4.8,
      reviewCount: 50,
      availableToday: true,
    },
    {
      id: 'pro-unrated',
      name: 'Unrated Verified',
      categoryId: 'cat-ac-repair',
      areas: ['Nugegoda'],
      active: true,
      verified: true,
      averageRating: null,
      reviewCount: 0,
      availableToday: true,
    },
    {
      id: 'pro-top',
      name: 'Top Rated',
      categoryId: 'cat-ac-repair',
      areas: ['Nugegoda'],
      active: true,
      verified: true,
      averageRating: 4.9,
      reviewCount: 12,
      availableToday: false,
    },
    {
      id: 'pro-unverified',
      name: 'Unverified Excluded',
      categoryId: 'cat-ac-repair',
      areas: ['Nugegoda'],
      active: true,
      verified: false,
      averageRating: 5.0,
      reviewCount: 200,
      availableToday: true,
    },
    {
      id: 'pro-inactive',
      name: 'Inactive Excluded',
      categoryId: 'cat-ac-repair',
      areas: ['Nugegoda'],
      active: false,
      verified: true,
      averageRating: 5.0,
      reviewCount: 200,
      availableToday: true,
    },
  ];

  const ranked = rankProvidersRec06(fixtures, {
    categorySlug: 'ac-repair',
    area: 'Nugegoda',
  });

  assert.deepEqual(
    ranked.map((p) => p.id),
    ['pro-top', 'pro-a', 'pro-b', 'pro-unrated']
  );

  const todayOnly = rankProvidersRec06(fixtures, {
    categorySlug: 'ac-repair',
    area: 'Nugegoda',
    when: 'today',
  });
  assert.deepEqual(
    todayOnly.map((p) => p.id),
    ['pro-a', 'pro-b', 'pro-unrated']
  );

  const genuineEmpty = rankProvidersRec06(SEEDED_PROFESSIONALS, {
    categorySlug: 'ac-repair',
    area: 'Jaffna',
  });
  assert.deepEqual(genuineEmpty, []);

  const fifteen = Array.from({ length: 15 }, (_, idx) => ({
    id: `pro-${String(idx + 1).padStart(2, '0')}`,
    name: `Pro ${idx + 1}`,
    categoryId: 'cat-ac-repair',
    areas: ['Nugegoda'],
    active: true,
    verified: true,
    averageRating: 4.5,
    reviewCount: 10,
    availableToday: true,
  }));
  assert.equal(
    rankProvidersRec06(fifteen, { categorySlug: 'ac-repair', area: 'Nugegoda' }).length,
    REC06_MAX_RESULTS
  );
  assert.equal(findCategoryBySlugOrName('Cooling & ventilation')?.slug, 'ac-repair');
});

test('AT-24 REC-12 discovery API degrades gracefully when recommendations return 503', async () => {
  const client = createApiClient({
    fetchImpl: async (url) => {
      if (url.includes('/professionals/recommendations')) {
        return {
          ok: false,
          status: 503,
          headers: { get: () => 'application/json' },
          json: async () => ({
            code: RECOMMENDATIONS_UNAVAILABLE_CODE,
            message: 'Recommendations disabled',
          }),
        };
      }
      return {
        ok: true,
        status: 200,
        headers: { get: () => 'application/json' },
        json: async () => ({ items: [{ id: 'pro-01-nimal', name: 'Nimal Perera' }] }),
      };
    },
  });

  const discoveryApi = createCustomerDiscoveryApi(client);
  const rec = await discoveryApi.getRecommendations({
    categoryId: 'cat-ac-repair',
    areaId: 'Nugegoda',
  });
  assert.equal(rec.unavailable, true);
  assert.deepEqual(rec.items, []);

  const ordinary = await discoveryApi.searchProfessionals({
    categoryId: 'cat-ac-repair',
    area: 'Nugegoda',
  });
  assert.equal(ordinary.items.length, 1);
});
