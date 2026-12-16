/**
 * Skillora Module 9 — Customer Support Entry Points & Help Centre (@skillora/shared)
 * Requirements: CS-01, CS-03, CS-04, CS-05, CS-09, AT-01, AT-06, AT-07, AT-10, AT-12
 */

export const TICKET_STATUSES = Object.freeze({
  OPEN: 'OPEN',
  IN_PROGRESS: 'IN_PROGRESS',
  RESOLVED: 'RESOLVED',
  CLOSED: 'CLOSED',
  REOPENED: 'REOPENED',
});

export const TICKET_STATUS_LABELS = Object.freeze({
  [TICKET_STATUSES.OPEN]: 'Open',
  [TICKET_STATUSES.IN_PROGRESS]: 'In progress',
  [TICKET_STATUSES.RESOLVED]: 'Resolved',
  [TICKET_STATUSES.CLOSED]: 'Closed',
  [TICKET_STATUSES.REOPENED]: 'Reopened',
});

export const SUPPORT_TICKET_CATEGORIES = Object.freeze([
  'Support with a reference',
  'Account & access',
  'Bookings & billing',
  'Safety & policy',
]);

export const SEEDED_HELP_ARTICLES = Object.freeze([
  {
    id: 'art-verification',
    title: 'How verification works',
    subtitle: 'Accounts and documents',
    category: 'ACCOUNTS',
    subCategory: 'VERIFICATION',
    iconTone: 'sky',
    iconKey: 'book',
    paragraphs: [
      'Open your work profile and choose Verification. Upload current documents in the secure form.',
      'Check progress in the same place. If a file needs a correction, replace only that file.',
      'For an update, send support the submission reference. Keep original documents in Verification.',
    ],
  },
  {
    id: 'art-protect-account',
    title: 'Protect your account',
    subtitle: 'Access and security',
    category: 'ACCESS',
    subCategory: 'SECURITY',
    iconTone: 'mint',
    iconKey: 'shield',
    paragraphs: [
      'Use a unique password of at least 8 characters and avoid sharing verification codes sent to your inbox.',
      'If you suspect unauthorised activity, change your password right away from Preferences in the You tab.',
      'Never include passwords, identity card scans, or card PINs inside support chat messages.',
    ],
  },
  {
    id: 'art-bookings-quotes',
    title: 'Bookings and quotes',
    subtitle: 'Service guides',
    category: 'SERVICES',
    subCategory: 'BOOKINGS',
    iconTone: 'honey',
    iconKey: 'file',
    paragraphs: [
      'Compare labour, parts, and warranty cover side by side before choosing a visit day and time slot.',
      'Eligible bookings can be rescheduled or cancelled directly from the booking detail sheet.',
      'After work is finished, use Check the work to inspect photos, receipts, warranty claims, and reviews.',
    ],
  },
]);

export const SEEDED_SUPPORT_TICKETS = Object.freeze([
  {
    id: 'SK-2408',
    subject: 'Warranty follow-up',
    category: 'Support with a reference',
    status: TICKET_STATUSES.IN_PROGRESS,
    statusLabel: 'In progress',
    listSubtitle: '1 new reply',
    assigneeName: 'Sam',
    assigneeRole: 'Support officer',
    version: 2,
    reopenEligible: false,
    feedbackSubmitted: false,
    referral: {
      status: 'REFERRED_FOR_REVIEW',
      title: 'Referred for review',
      body: 'Your ticket stays open. Only the assigned team can review the original evidence.',
    },
  },
  {
    id: 'SK-2172',
    subject: 'Changing my email',
    category: 'Account & access',
    status: TICKET_STATUSES.RESOLVED,
    statusLabel: 'Resolved',
    listSubtitle: 'Resolved',
    assigneeName: 'Sam',
    assigneeRole: 'Support officer',
    version: 3,
    reopenEligible: true,
    feedbackSubmitted: false,
    referral: null,
  },
]);

export const SEEDED_TICKET_MESSAGES = Object.freeze({
  'SK-2408': [
    {
      id: 'sm-01',
      sequence: 1,
      senderRole: 'CUSTOMER',
      body: 'Any updates on case CA-318?',
      sentAtLabel: '09:17',
      isRead: true,
      attachments: [],
    },
    {
      id: 'sm-02',
      sequence: 2,
      senderRole: 'SUPPORT',
      body: "Thanks for the reference. I've asked the review team for an update. I'll post their reply here.",
      sentAtLabel: '09:36',
      isRead: true,
      attachments: [],
    },
  ],
  'SK-2172': [
    {
      id: 'sm-03',
      sequence: 1,
      senderRole: 'CUSTOMER',
      body: 'Please help me update my account email.',
      sentAtLabel: 'Yesterday',
      isRead: true,
      attachments: [],
    },
    {
      id: 'sm-04',
      sequence: 2,
      senderRole: 'SUPPORT',
      body: 'Your email update is complete. You can sign in with your new address now.',
      sentAtLabel: 'Yesterday',
      isRead: true,
      attachments: [],
    },
  ],
});

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function filterHelpArticles(articles = [], query = '') {
  const clean = typeof query === 'string' ? query.trim().toLowerCase() : '';
  if (!clean) {
    return articles;
  }
  return articles.filter((article) => {
    const haystack = [
      article.title,
      article.subtitle,
      article.category,
      article.subCategory,
      ...(Array.isArray(article.paragraphs) ? article.paragraphs : []),
    ]
      .filter(Boolean)
      .join(' ')
      .toLowerCase();
    return haystack.includes(clean);
  });
}

export function validateSupportTicketForm({
  category = '',
  subject = '',
  description = '',
} = {}) {
  const fieldErrors = {};
  if (!String(category || '').trim()) {
    fieldErrors.category = 'Choose a support category.';
  }
  if (String(subject || '').trim().length < 4) {
    fieldErrors.subject = 'Enter a brief subject for your ticket.';
  }
  if (String(description || '').trim().length < 8) {
    fieldErrors.description = 'Describe your question or include a reference.';
  }
  return {
    valid: Object.keys(fieldErrors).length === 0,
    fieldErrors,
  };
}

export function validateReopenReason(reason = '') {
  const clean = typeof reason === 'string' ? reason.trim() : '';
  if (clean.length < 6) {
    return {
      valid: false,
      error: 'Tell us what still needs attention (at least 6 characters).',
    };
  }
  return { valid: true, error: null };
}

export function validateSupportFeedback({
  rating = 0,
  alreadySubmitted = false,
} = {}) {
  if (alreadySubmitted) {
    return {
      valid: false,
      error: 'Support feedback has already been submitted for this ticket.',
    };
  }
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
    return {
      valid: false,
      error: 'Select a rating from 1 to 5 stars.',
    };
  }
  return { valid: true, error: null };
}

export function validateSuspensionAppeal({
  email = '',
  suspensionRef = '',
  grounds = '',
} = {}) {
  const fieldErrors = {};
  const cleanEmail = String(email || '').trim();
  const cleanRef = String(suspensionRef || '').trim();
  const cleanGrounds = String(grounds || '').trim();

  if (!EMAIL_PATTERN.test(cleanEmail)) {
    fieldErrors.email = 'Enter the email address on your account.';
  }
  if (cleanRef.length < 3) {
    fieldErrors.suspensionRef = 'Enter your suspension reference (e.g. SU-405).';
  }
  if (cleanGrounds.length < 8) {
    fieldErrors.grounds = 'Explain why your account should be reviewed.';
  }

  return {
    valid: Object.keys(fieldErrors).length === 0,
    fieldErrors,
  };
}

export function isStaleTicketConflictError(error) {
  if (!error) {
    return false;
  }
  return (
    error.status === 409 ||
    error.code === 'VERSION_CONFLICT' ||
    error.code === 'STALE_TICKET_VERSION'
  );
}

export function createCustomerSupportApi(apiClient) {
  return {
    listTicketCategories: () => apiClient.get('/support/ticket-categories'),

    listTickets: (params = {}) =>
      apiClient.get('/support/tickets', { query: params }),

    getTicket: (ticketId) => apiClient.get(`/support/tickets/${ticketId}`),

    createTicket: (payload) =>
      apiClient.post('/support/tickets', payload, {
        idempotent: true,
        idempotencyOperation: 'support-ticket-create',
      }),

    reopenTicket: (ticketId, payload) =>
      apiClient.post(
        `/support/tickets/${ticketId}/transitions`,
        { action: 'REOPEN', ...payload },
        {
          idempotent: true,
          idempotencyOperation: 'support-ticket-reopen',
        }
      ),

    getTicketMessages: (ticketId) =>
      apiClient.get(`/support/tickets/${ticketId}/messages`),

    sendTicketMessage: (ticketId, payload) =>
      apiClient.post(`/support/tickets/${ticketId}/messages`, payload, {
        idempotent: true,
        idempotencyOperation: 'support-message-send',
      }),

    markTicketRead: (ticketId) =>
      apiClient.put(`/support/tickets/${ticketId}/conversation/read`, {}),

    getTicketReferrals: (ticketId) =>
      apiClient.get(`/support/tickets/${ticketId}/referrals`),

    submitTicketFeedback: (ticketId, payload) =>
      apiClient.post(`/support/tickets/${ticketId}/feedback`, payload, {
        idempotent: true,
        idempotencyOperation: 'support-feedback-submit',
      }),

    listHelpArticles: (params = {}) =>
      apiClient.get('/help/articles', { query: params }),

    getHelpArticle: (articleId) => apiClient.get(`/help/articles/${articleId}`),

    submitArticleFeedback: (articleId, helpful) =>
      apiClient.put(`/help/articles/${articleId}/feedback`, {
        helpful: Boolean(helpful),
      }),

    submitSuspensionAppeal: (payload) =>
      apiClient.post('/support/appeals', payload, {
        idempotent: true,
        idempotencyOperation: 'suspension-appeal-create',
      }),
  };
}
