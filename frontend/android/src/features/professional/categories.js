export const professionalCategories = [
  {
    id: 'air-conditioning',
    slug: 'ac-repair',
    name: 'Air conditioning',
    description: 'Installation, servicing, and repair of air-conditioning systems.',
  },
  {
    id: 'electrical',
    slug: 'electrical',
    name: 'Electrical',
    description: 'Residential electrical installation, inspection, and repair.',
  },
  {
    id: 'plumbing',
    slug: 'plumbing',
    name: 'Plumbing',
    description: 'Pipe, fixture, drainage, and water-system services.',
  },
  {
    id: 'appliance-repair',
    slug: 'appliance-repair',
    name: 'Appliance repair',
    description: 'Diagnosis and repair for common household appliances.',
  },
  {
    id: 'carpentry',
    slug: 'carpentry',
    name: 'Carpentry',
    description: 'Furniture, fittings, and small construction work.',
  },
  {
    id: 'painting',
    slug: 'painting',
    name: 'Painting',
    description: 'Interior and exterior surface preparation and painting.',
  },
];

export function searchProfessionalCategories(categories, query) {
  const list = Array.isArray(categories) ? categories : [];
  const normalizedQuery = String(query || '').trim().toLowerCase();
  if (!normalizedQuery) {
    return list;
  }

  return list.filter((category) => (
    String(category?.name || '').toLowerCase().includes(normalizedQuery)
    || String(category?.description || category?.exploreTitle || '').toLowerCase().includes(normalizedQuery)
  ));
}

export function normalizeServiceCategoriesResponse(response) {
  const rawItems = Array.isArray(response)
    ? response
    : Array.isArray(response?.items)
      ? response.items
      : [];

  return rawItems
    .filter((item) => (
      item
      && typeof item.id === 'string'
      && item.id.trim()
      && typeof item.name === 'string'
      && item.name.trim()
    ))
    .map((item) => ({
      id: item.id.trim(),
      slug: typeof item.slug === 'string' && item.slug.trim() ? item.slug.trim() : item.id.trim(),
      name: item.name.trim(),
      description: typeof item.description === 'string' && item.description.trim()
        ? item.description.trim()
        : (typeof item.exploreTitle === 'string' ? item.exploreTitle.trim() : ''),
    }));
}

export function createCategoriesApi(apiClient) {
  if (!apiClient || typeof apiClient !== 'object' || typeof apiClient.get !== 'function') {
    throw new TypeError('A shared API client with a get method is required.');
  }

  return {
    list(options) {
      return apiClient.get('service-categories', { skipAuth: true, ...options });
    },
  };
}
