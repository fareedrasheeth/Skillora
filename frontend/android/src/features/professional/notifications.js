import { initialServiceRequests } from './serviceRequests.js';
import { sampleVacancies } from './career.js';
import { initialWorkOrders } from './workOrders.js';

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

export function getProfessionalNotificationDestination(notification) {
  if (!notification || typeof notification.reference !== 'string') {
    return { ok: false, error: 'This notification does not have a safe destination.' };
  }

  const routes = {
    work_order_message: {
      pathname: '/professional/work-order/[id]/messages',
      params: { id: notification.reference },
    },
    service_request: {
      pathname: '/professional/request/[id]',
      params: { id: notification.reference },
    },
    verification: { pathname: '/professional/verification' },
    vacancy: {
      pathname: '/professional/vacancy/[id]',
      params: { id: notification.reference },
    },
  };
  const destination = routes[notification.type];
  if (!destination) {
    return { ok: false, error: 'This notification destination is not supported.' };
  }
  if (notification.type !== 'verification' && !notification.reference.trim()) {
    return { ok: false, error: 'This notification is missing its required reference.' };
  }
  const knownReferences = {
    work_order_message: initialWorkOrders.map((workOrder) => workOrder.id),
    service_request: initialServiceRequests.map((request) => request.id),
    vacancy: sampleVacancies.map((vacancy) => vacancy.id),
  }[notification.type];
  if (knownReferences && !knownReferences.includes(notification.reference)) {
    return { ok: false, error: 'This notification points to an unavailable preview item.' };
  }

  return { ok: true, destination };
}
