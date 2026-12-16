import React, {
  createContext,
  useCallback,
  useMemo,
  useState,
} from 'react';
import {
  SEEDED_PROFESSIONALS,
  SERVICE_CATEGORIES,
  createCustomerDiscoveryApi,
  findCategoryBySlugOrName,
  rankProvidersRec06,
} from '../../shared/src/customerDiscovery';
import { useCustomerAuth } from '@/hooks/useCustomerAuth';

export const CustomerDiscoveryContext = createContext(null);

const INITIAL_RECENTLY_VIEWED = [
  {
    id: 'recent-cat-ac',
    type: 'category',
    categorySlug: 'ac-repair',
    title: 'AC repair',
    subtitle: 'Nugegoda',
  },
  {
    id: 'recent-pro-nimal',
    type: 'professional',
    providerId: 'pro-01-nimal',
    initials: 'NP',
    avatarTone: 'mint',
    title: 'Nimal Perera',
    subtitle: 'AC technician · 4.9',
  },
];

const INITIAL_ACTIVITY = [
  {
    id: 'act-sr-710',
    title: 'AC repair',
    subtitle: '2 quotes ready to compare',
    requestId: 'SR-710',
  },
];

export function CustomerDiscoveryProvider({ children }) {
  const { api, activeAddress } = useCustomerAuth();
  const discoveryApi = useMemo(() => createCustomerDiscoveryApi(api), [api]);

  const [categories, setCategories] = useState(() => [...SERVICE_CATEGORIES]);
  const [savedProviderIds, setSavedProviderIds] = useState(() => []);
  const [recentlyViewed, setRecentlyViewed] = useState(INITIAL_RECENTLY_VIEWED);
  const [recentActivity] = useState(INITIAL_ACTIVITY);
  const [filters, setFilters] = useState(() => ({
    trade: 'AC repair',
    area: activeAddress?.area || 'Nugegoda',
    when: 'anytime', // 'anytime' | 'today' | 'date'
    selectedDate: null,
  }));

  const refreshCategories = useCallback(async () => {
    try {
      const res = await discoveryApi.listCategories();
      const items = Array.isArray(res?.items) ? res.items : Array.isArray(res) ? res : null;
      if (items && items.length > 0) {
        setCategories(items);
      }
      return { mode: 'live' };
    } catch (err) {
      if (err?.status === 0) {
        setCategories([...SERVICE_CATEGORIES]);
        return { mode: 'preview' };
      }
      throw err;
    }
  }, [discoveryApi]);

  const searchProviders = useCallback(
    async ({
      categorySlug,
      area,
      when = 'anytime',
      selectedDate = null,
      query = '',
      simulateRecommendationsOutage = false,
      signal,
    } = {}) => {
      const resolvedCategory = findCategoryBySlugOrName(categorySlug);
      const effectiveArea = area !== undefined ? area : activeAddress?.area || 'Nugegoda';

      const localFallback = () =>
        rankProvidersRec06(SEEDED_PROFESSIONALS, {
          categoryId: resolvedCategory?.id,
          categorySlug,
          area: effectiveArea,
          when,
          selectedDate,
          query,
        });

      if (simulateRecommendationsOutage) {
        const ordinary = localFallback();
        return {
          items: ordinary,
          recommendationsUnavailable: true,
          mode: 'fallback',
        };
      }

      try {
        const recResult = await discoveryApi.getRecommendations({
          categoryId: resolvedCategory?.id,
          areaId: effectiveArea,
          startsAt: when === 'today' ? new Date().toISOString() : undefined,
          endsAt: when === 'today' ? new Date(Date.now() + 4 * 3600 * 1000).toISOString() : undefined,
        });

        if (recResult.unavailable) {
          const ordinaryRes = await discoveryApi.searchProfessionals({
            categoryId: resolvedCategory?.id,
            area: effectiveArea,
            q: query,
          });
          return {
            items: Array.isArray(ordinaryRes?.items) ? ordinaryRes.items : localFallback(),
            recommendationsUnavailable: true,
            mode: 'live-fallback',
          };
        }

        if (signal?.aborted) {
          return { items: [], recommendationsUnavailable: false, aborted: true };
        }

        return {
          items: recResult.items,
          recommendationsUnavailable: false,
          mode: 'live',
        };
      } catch (err) {
        if (err?.status === 0) {
          return {
            items: localFallback(),
            recommendationsUnavailable: false,
            mode: 'preview',
          };
        }
        return {
          items: localFallback(),
          recommendationsUnavailable: true,
          mode: 'fallback',
        };
      }
    },
    [discoveryApi, activeAddress]
  );

  const getProfessionalById = useCallback(
    (providerId) =>
      SEEDED_PROFESSIONALS.find((pro) => pro.id === providerId) || null,
    []
  );

  const isProviderSaved = useCallback(
    (providerId) => savedProviderIds.includes(providerId),
    [savedProviderIds]
  );

  const toggleSaveProvider = useCallback((providerId) => {
    let added = false;
    setSavedProviderIds((prev) => {
      if (prev.includes(providerId)) {
        added = false;
        return prev.filter((id) => id !== providerId);
      }
      added = true;
      return [...prev, providerId];
    });
    return added;
  }, []);

  const recordViewedCategory = useCallback((category, areaName) => {
    if (!category) {
      return;
    }
    const entry = {
      id: `recent-cat-${category.slug}`,
      type: 'category',
      categorySlug: category.slug,
      title: category.name,
      subtitle: areaName || 'Nugegoda',
    };
    setRecentlyViewed((prev) => [
      entry,
      ...prev.filter((item) => item.id !== entry.id),
    ].slice(0, 4));
  }, []);

  const recordViewedProfessional = useCallback((pro) => {
    if (!pro) {
      return;
    }
    const entry = {
      id: `recent-pro-${pro.id}`,
      type: 'professional',
      providerId: pro.id,
      initials: pro.name
        .split(/\s+/)
        .map((p) => p[0])
        .join('')
        .slice(0, 2)
        .toUpperCase(),
      avatarTone: pro.avatarTone || 'mint',
      title: pro.name,
      subtitle: `${pro.role}${typeof pro.averageRating === 'number' ? ` · ${pro.averageRating.toFixed(1)}` : ''}`,
    };
    setRecentlyViewed((prev) => [
      entry,
      ...prev.filter((item) => item.id !== entry.id),
    ].slice(0, 4));
  }, []);

  const value = useMemo(
    () => ({
      categories,
      savedProviderIds,
      recentlyViewed,
      recentActivity,
      filters,
      setFilters,
      refreshCategories,
      searchProviders,
      getProfessionalById,
      isProviderSaved,
      toggleSaveProvider,
      recordViewedCategory,
      recordViewedProfessional,
    }),
    [
      categories,
      savedProviderIds,
      recentlyViewed,
      recentActivity,
      filters,
      refreshCategories,
      searchProviders,
      getProfessionalById,
      isProviderSaved,
      toggleSaveProvider,
      recordViewedCategory,
      recordViewedProfessional,
    ]
  );

  return (
    <CustomerDiscoveryContext.Provider value={value}>
      {children}
    </CustomerDiscoveryContext.Provider>
  );
}
