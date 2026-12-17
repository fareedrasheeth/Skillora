import { initialServiceRequests } from './serviceRequests.js';
import { sampleVacancies } from './career.js';
import { initialWorkOrders } from './workOrders.js';

const destinationBuilders = new Map([
  ['work_order_message', (reference) => ({
    pathname: '/professional/work-order/[id]/messages',
    params: { id: reference },
  })],
  ['service_request', (reference) => ({
    pathname: '/professional/request/[id]',
    params: { id: reference },
  })],
  ['verification', () => ({ pathname: '/professional/verification' })],
  ['vacancy', (reference) => ({
    pathname: '/professional/vacancy/[id]',
    params: { id: reference },
  })],
]);

const knownReferences = new Map([
  ['work_order_message', new Set(initialWorkOrders.map((workOrder) => workOrder.id))],
  ['service_request', new Set(initialServiceRequests.map((request) => request.id))],
  ['vacancy', new Set(sampleVacancies.map((vacancy) => vacancy.id))],
]);

const notificationTimeFormatter = new Intl.DateTimeFormat('en', {
  month: 'short',
  day: 'numeric',
  hour: 'numeric',
  minute: '2-digit',
});

export const initialProfessionalNotifications = [
  {
    id: 'notification-message-1',
    type: 'work_order_message',
    title: 'New message about your work order',
    detail: 'BK-1843  ·  Inverter inspection',
    createdAt: '2026-12-15T09:24:00.000Z',
    read: false,
    reference: 'BK-1843',
  },
  {
    id: 'notification-request-1',
    type: 'service_request',
    title: 'New AC repair request',
    detail: 'SR-710  ·  Nugegoda',
    createdAt: '2026-12-15T09:12:00.000Z',
    read: false,
    reference: 'SR-710',
  },
  {
    id: 'notification-verification-1',
    type: 'verification',
    title: 'Certificate needs attention',
    detail: 'Example status  ·  Verification',
    createdAt: '2026-12-15T08:30:00.000Z',
    read: false,
    reference: '',
  },
  {
    id: 'notification-vacancy-1',
    type: 'vacancy',
    title: 'New role in Colombo',
    detail: 'VAC-204  ·  Serendib Services',
    createdAt: '2026-12-14T16:00:00.000Z',
    read: true,
    reference: 'VAC-204',
  },
];

export function formatProfessionalNotificationTime(value) {
  if (typeof value !== 'string' || !value.trim()) {
    return 'Time unavailable';
  }
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? 'Time unavailable'
    : notificationTimeFormatter.format(date);
}

export function getProfessionalNotificationDestination(notification, dynamicCollections = null) {
  if (!notification || typeof notification !== 'object' || Array.isArray(notification)
    || typeof notification.reference !== 'string') {
    return { ok: false, error: 'This notification does not have a safe destination.' };
  }

  const buildDestination = destinationBuilders.get(notification.type);
  if (!buildDestination) {
    return { ok: false, error: 'This notification destination is not supported.' };
  }
  if (notification.type !== 'verification' && !notification.reference.trim()) {
    return { ok: false, error: 'This notification is missing its required reference.' };
  }

  if (dynamicCollections && typeof dynamicCollections === 'object') {
    const dynamicMap = {
      work_order_message: new Set((dynamicCollections.workOrders || []).map((item) => item.id)),
      service_request: new Set((dynamicCollections.serviceRequests || []).map((item) => item.id)),
      vacancy: new Set((dynamicCollections.vacancies || []).map((item) => item.id)),
    };
    const allowedDynamic = dynamicMap[notification.type];
    if (allowedDynamic && !allowedDynamic.has(notification.reference)) {
      return { ok: false, error: 'This notification points to an unavailable item.' };
    }
    return { ok: true, destination: buildDestination(notification.reference) };
  }

  const allowedReferences = knownReferences.get(notification.type);
  if (allowedReferences && !allowedReferences.has(notification.reference)) {
    return { ok: false, error: 'This notification points to an unavailable preview item.' };
  }

  return { ok: true, destination: buildDestination(notification.reference) };
}

const TARGET_TYPE_MAP = {
  WORK_ORDER: 'work_order_message',
  WORK_ORDER_MESSAGE: 'work_order_message',
  SERVICE_CHAT: 'work_order_message',
  SERVICE_REQUEST: 'service_request',
  VERIFICATION: 'verification',
  VACANCY: 'vacancy',
  VACANCY_MATCH: 'vacancy',
};

export function normalizeNotification(item = {}) {
  const rawType = typeof item.type === 'string'
    ? item.type
    : (typeof item.targetType === 'string' ? item.targetType : '');
  const mappedType = TARGET_TYPE_MAP[rawType.toUpperCase()] || item.type || 'verification';

  return {
    id: String(item.id || ''),
    type: mappedType,
    title: String(item.title || 'Workspace update'),
    detail: String(item.detail || item.subtitle || item.body || ''),
    createdAt: item.createdAt || item.sentAt || null,
    read: Boolean(item.read),
    reference: String(item.reference ?? item.targetId ?? ''),
  };
}

export function createNotificationsApi(apiClient) {
  const requiredMethods = ['getPage', 'put'];
  if (!apiClient || typeof apiClient !== 'object'
    || requiredMethods.some((method) => typeof apiClient[method] !== 'function')) {
    throw new TypeError('A shared API client with getPage and put methods is required.');
  }

  return {
    list(query = { page: 0, size: 30 }, options) {
      return apiClient.getPage(
        'notifications',
        { page: query?.page ?? 0, size: query?.size ?? 30, ...(query || {}) },
        options,
      );
    },
    markRead(notificationId, options) {
      if (typeof notificationId !== 'string' || !notificationId.trim()) {
        throw new TypeError('A notification ID is required.');
      }
      return apiClient.put(
        `notifications/${encodeURIComponent(notificationId.trim())}/read`,
        {},
        options,
      );
    },
    markAllRead(options) {
      return apiClient.put('notifications/read-all', {}, options);
    },
  };
}
