/**
 * Skillora Module 5 — Live Job Tracking, Work Evidence, Service Chat & Notifications (@skillora/shared)
 * Requirements: FR-27, FR-29, FR-30
 */

export const WORK_TIMELINE_STEPS = Object.freeze([
  { id: 'BOOKING_CONFIRMED', label: 'Booking confirmed', timestamp: '08:30' },
  { id: 'ON_THE_WAY', label: 'On the way', timestamp: '09:41' },
  { id: 'IN_PROGRESS', label: 'Service in progress', timestamp: 'Next' },
  { id: 'CHECK_WORK', label: 'Check completed work', timestamp: '' },
]);

export const SEEDED_CONVERSATIONS = Object.freeze([
  {
    id: 'conv-bk-1842',
    kind: 'SERVICE',
    bookingId: 'BK-1842',
    participantName: 'Nimal Perera',
    initials: 'NP',
    avatarTone: 'mint',
    categorySlug: 'ac-repair',
    categoryName: 'AC repair',
    dateLabel: '16 Dec',
    bookingStatus: 'Booked',
    lastMessagePreview: 'I’m on my way now.',
    lastMessageTime: '09:41',
    unreadCount: 0,
  },
  {
    id: 'conv-sk-2408',
    kind: 'SUPPORT',
    ticketId: 'SK-2408',
    participantName: 'Skillora Support',
    initials: 'SJ',
    avatarTone: 'peach',
    lastMessagePreview: 'We’ve asked the review team.',
    lastMessageTime: '09:36',
    unreadCount: 1,
  },
  {
    id: 'conv-qt-sahan',
    kind: 'SERVICE',
    bookingId: 'BK-1842',
    participantName: 'Sahan Dias',
    initials: 'SD',
    avatarTone: 'sky',
    categorySlug: 'ac-repair',
    categoryName: 'AC repair',
    dateLabel: '17 Dec',
    bookingStatus: 'Quoted',
    lastMessagePreview: 'Your quote is ready.',
    lastMessageTime: 'Yesterday',
    unreadCount: 0,
  },
]);

export const SEEDED_MESSAGES = Object.freeze({
  'conv-bk-1842': [
    {
      id: 'msg-1',
      sequence: 1,
      senderRole: 'CUSTOMER',
      body: 'Hi Nimal, the side entrance is open.',
      sentAtLabel: '09:24',
      isRead: true,
      attachments: [],
    },
    {
      id: 'msg-2',
      sequence: 2,
      senderRole: 'PROVIDER',
      body: 'Thanks, Anjali. I’m on my way now. I should be there by 10.',
      sentAtLabel: '09:41',
      isRead: true,
      attachments: [],
    },
  ],
  'conv-qt-sahan': [
    {
      id: 'msg-sahan-1',
      sequence: 1,
      senderRole: 'PROVIDER',
      body: 'Your quote is ready. Let me know if Thursday works.',
      sentAtLabel: 'Yesterday',
      isRead: true,
      attachments: [],
    },
  ],
});

export const SEEDED_NOTIFICATIONS = Object.freeze([
  {
    id: 'notif-1',
    group: 'Today',
    type: 'JOB_STATUS',
    title: 'Nimal is on the way',
    subtitle: 'BK-1842 · 09:41',
    targetType: 'BOOKING',
    targetId: 'BK-1842',
    read: false,
  },
  {
    id: 'notif-2',
    group: 'Today',
    type: 'SUPPORT_REPLY',
    title: 'New support reply',
    subtitle: 'SK-2408 · 09:36',
    targetType: 'SUPPORT_TICKET',
    targetId: 'SK-2408',
    read: false,
  },
  {
    id: 'notif-3',
    group: 'Today',
    type: 'QUOTE_RECEIVED',
    title: 'A second quote is ready',
    subtitle: 'AC repair · 08:15',
    targetType: 'QUOTES',
    targetId: 'SR-710',
    read: true,
  },
  {
    id: 'notif-4',
    group: 'Earlier',
    type: 'LOYALTY_EARNED',
    title: 'You earned 40 points',
    subtitle: 'Thanks for reviewing your visit.',
    targetType: 'REWARDS',
    targetId: 'rewards',
    read: true,
  },
  {
    id: 'notif-5',
    group: 'Earlier',
    type: 'CASE_SUBMITTED',
    title: 'Case sent for review',
    subtitle: 'CA-318 · Yesterday',
    targetType: 'CASE',
    targetId: 'CA-318',
    read: true,
  },
]);

export function buildWorkTimeline(workStatus = 'ON_THE_WAY') {
  const statusIndexMap = {
    BOOKED: 0,
    ON_THE_WAY: 1,
    IN_PROGRESS: 2,
    COMPLETED: 3,
  };
  const activeIdx = statusIndexMap[workStatus] ?? 1;

  return WORK_TIMELINE_STEPS.map((step, index) => ({
    ...step,
    state:
      index < activeIdx
        ? 'done'
        : index === activeIdx
          ? 'current'
          : 'upcoming',
  }));
}

export function createCustomerTrackingApi(apiClient) {
  return {
    getWorkOrder: (workOrderId) => apiClient.get(`/work-orders/${workOrderId}`),

    getWorkEvidence: (workOrderId) =>
      apiClient.get(`/work-orders/${workOrderId}/evidence`),

    getWorkReceipt: (workOrderId) =>
      apiClient.get(`/work-orders/${workOrderId}/receipt`),

    listServiceMessages: (conversationId, query = {}) =>
      apiClient.get(`/conversations/${conversationId}/messages`, { query }),

    sendServiceMessage: (conversationId, payload) =>
      apiClient.post(`/conversations/${conversationId}/messages`, payload, {
        idempotent: true,
        idempotencyOperation: 'service-chat-send',
      }),

    listNotifications: (query = {}) => apiClient.get('/notifications', { query }),

    markNotificationRead: (notificationId) =>
      apiClient.put(`/notifications/${notificationId}/read`, {}),
  };
}
