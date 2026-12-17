export const initialServiceRequests = [
  {
    id: 'SR-710',
    customer: 'Anjali Fernando',
    initials: 'AF',
    location: 'Nugegoda',
    distance: '1.2 km',
    preferredDate: 'Wed 16 Dec',
    preferredTime: 'Morning',
    title: 'Leaking split AC',
    description: 'My split AC is leaking indoors. Could you check the drain hose and clean the unit?',
    urgency: 'Urgent',
    attachment: 'Indoor unit.jpg',
    quote: null,
  },
  {
    id: 'SR-711',
    customer: 'Kavindi Silva',
    initials: 'KS',
    location: 'Delkanda',
    distance: '2.4 km',
    preferredDate: 'Thu 17 Dec',
    preferredTime: 'Afternoon',
    title: 'Ceiling fan repair',
    description: 'The ceiling fan is making noise and sometimes stops after a few minutes.',
    urgency: 'New',
    attachment: null,
    quote: null,
  },
  {
    id: 'SR-712',
    customer: 'Rizwan Haleem',
    initials: 'RH',
    location: 'Wijerama',
    distance: '3.1 km',
    preferredDate: 'Fri 18 Dec',
    preferredTime: 'Morning',
    title: 'AC service',
    description: 'I would like a routine service and filter clean for a wall-mounted AC.',
    urgency: 'New',
    attachment: null,
    quote: null,
  },
];

function computeInitials(name) {
  return String(name || '')
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join('') || 'CU';
}

export function normalizeServiceRequest(item = {}) {
  const customer = String(item.customer || item.customerName || 'Customer').trim();
  return {
    id: String(item.id || ''),
    customer,
    initials: item.initials || computeInitials(customer),
    location: String(item.location || item.area || 'Area unavailable'),
    distance: String(item.distance || (typeof item.distanceKm === 'number' ? `${item.distanceKm} km` : 'Nearby')),
    preferredDate: String(item.preferredDate || item.preferredDateLabel || 'Flexible date'),
    preferredTime: String(item.preferredTime || item.preferredTimeWindow || 'Flexible time'),
    title: String(item.title || 'Service request'),
    description: String(item.description || ''),
    urgency: String(item.urgency || 'New'),
    attachment: item.attachment || item.attachmentName || null,
    attachmentFileId: item.attachmentFileId || null,
    quote: item.quote || null,
    bookingId: item.bookingId || item.quote?.bookingId || null,
    version: item.version,
  };
}

export function normalizeServiceRequestsPage(response) {
  const rawItems = Array.isArray(response)
    ? response
    : Array.isArray(response?.items)
      ? response.items
      : [];
  return rawItems
    .filter((item) => item && typeof item.id === 'string' && item.id.trim())
    .map(normalizeServiceRequest);
}

export function createServiceRequestsApi(apiClient) {
  const requiredMethods = ['get', 'getPage'];
  if (!apiClient || typeof apiClient !== 'object'
    || requiredMethods.some((method) => typeof apiClient[method] !== 'function')) {
    throw new TypeError('A shared API client with get and getPage methods is required.');
  }

  return {
    list(query = { page: 0, size: 20 }, options) {
      const normalizedQuery = {
        page: query?.page ?? 0,
        size: query?.size ?? 20,
        ...(query || {}),
      };
      return apiClient.getPage('professionals/me/service-requests', normalizedQuery, options);
    },
    getById(requestId, options) {
      if (typeof requestId !== 'string' || !requestId.trim()) {
        throw new TypeError('A service request ID is required.');
      }
      return apiClient.get(`service-requests/${encodeURIComponent(requestId.trim())}`, options);
    },
  };
}
