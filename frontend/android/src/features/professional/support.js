export const supportCategories = [
  'Account & profile',
  'Verification',
  'Bookings',
  'Quotations',
  'Career',
  'Other',
];

export const sampleSupportArticles = [
  {
    id: 'verification-help',
    title: 'How verification works',
    category: 'Verification',
    summary: 'Submit documents in your profile and check their status there.',
    body: [
      'Open your professional profile and choose Certificates & verification.',
      'Select the current documents requested for your trade. Check the status in the same place and replace only a file that needs correction.',
      'For an update, include your submission reference in a support ticket. Do not send identity documents, passwords, or payment details in support messages.',
    ],
  },
  {
    id: 'protect-account',
    title: 'Protect your account',
    category: 'Account & profile',
    summary: 'Keep sign-in and identity information private.',
    body: [
      'Never share your password or sign-in code with another person.',
      'Use your profile settings for contact changes. Support can guide you, but cannot change your password or make account decisions for you.',
    ],
  },
  {
    id: 'bookings-and-quotes',
    title: 'Bookings and quotations',
    category: 'Bookings',
    summary: 'Find booking and quote information in your professional workspace.',
    body: [
      'Review service requests and quotations from Jobs. Confirmed visits and availability are shown in Schedule.',
      'If you need help with a booking, contact support from that booking so its reference can be included. Support does not decide disputes or change bookings in this preview.',
    ],
  },
];

export const sampleSupportTickets = [
  {
    id: 'SUP-2405',
    subject: 'Verification progress',
    category: 'Verification',
    description: 'Could you check the status of my verification submission?',
    status: 'WAITING_FOR_USER',
    bookingId: null,
    createdAt: '2026-12-14T09:30:00.000Z',
    messages: [
      {
        id: 'SUP-2405-M1',
        sender: 'professional',
        body: 'Could you check the status of my verification submission?',
        createdAt: '2026-12-14T09:30:00.000Z',
      },
      {
        id: 'SUP-2405-M2',
        sender: 'support',
        body: 'Please reply with the submission reference. Do not attach identity documents here.',
        createdAt: '2026-12-14T10:00:00.000Z',
      },
    ],
    feedback: null,
  },
  {
    id: 'SUP-2172',
    subject: 'Updating my contact details',
    category: 'Account & profile',
    description: 'I needed help finding the profile contact settings.',
    status: 'RESOLVED',
    bookingId: null,
    createdAt: '2026-12-10T08:15:00.000Z',
    messages: [
      {
        id: 'SUP-2172-M1',
        sender: 'professional',
        body: 'I needed help finding the profile contact settings.',
        createdAt: '2026-12-10T08:15:00.000Z',
      },
      {
        id: 'SUP-2172-M2',
        sender: 'support',
        body: 'Open Profile and choose Edit profile to review the contact fields.',
        createdAt: '2026-12-10T08:40:00.000Z',
      },
    ],
    feedback: null,
  },
];

export function searchSupportArticles(articles, query) {
  if (!Array.isArray(articles)) {
    return [];
  }
  const search = typeof query === 'string' ? query.trim().toLocaleLowerCase('en') : '';
  if (!search) {
    return articles;
  }

  return articles.filter((article) => (
    [article.title, article.category, article.summary, ...article.body]
      .some((value) => value.toLocaleLowerCase('en').includes(search))
  ));
}

export function getSupportStatusLabel(status) {
  return {
    OPEN: 'Open',
    ASSIGNED: 'Assigned',
    IN_PROGRESS: 'In progress',
    WAITING_FOR_USER: 'Waiting for your reply',
    REFERRED_TO_ADMIN: 'Referred for authorised review',
    RESOLVED: 'Resolved',
    CLOSED: 'Closed',
    REOPENED: 'Reopened',
  }[status] || 'Status unavailable';
}

export function getSupportBookingContext(scheduleEvents, bookingId) {
  if (!Array.isArray(scheduleEvents) || typeof bookingId !== 'string' || !bookingId.trim()) {
    return null;
  }

  const booking = scheduleEvents.find((event) => (
    event?.kind === 'booking'
    && event.id === bookingId
    && typeof event.title === 'string'
  ));
  return booking ? { id: booking.id, title: booking.title } : null;
}

export function validateSupportTicketDraft(draft) {
  const errors = {};
  const subject = typeof draft?.subject === 'string' ? draft.subject.trim() : '';
  const description = typeof draft?.description === 'string' ? draft.description.trim() : '';

  if (subject.length < 3) {
    errors.subject = 'Enter a subject with at least 3 characters.';
  } else if (subject.length > 100) {
    errors.subject = 'Keep the subject to 100 characters or fewer.';
  }
  if (!supportCategories.includes(draft?.category)) {
    errors.category = 'Choose a support category.';
  }
  if (description.length < 10) {
    errors.description = 'Describe the issue in at least 10 characters.';
  } else if (description.length > 1000) {
    errors.description = 'Keep the description to 1,000 characters or fewer.';
  }

  return errors;
}

export function createSupportPreviewTicket(draft, { id, createdAt, bookingId = null }) {
  const errors = validateSupportTicketDraft(draft);
  if (!id || typeof id !== 'string') {
    errors.form = 'A preview ticket reference could not be created.';
  }
  if (!createdAt || Number.isNaN(Date.parse(createdAt))) {
    errors.form = 'A valid ticket creation time is required.';
  }
  if (bookingId !== null && (typeof bookingId !== 'string' || !bookingId.trim())) {
    errors.form = 'The booking reference is invalid.';
  }
  if (Object.keys(errors).length > 0) {
    return { ok: false, errors };
  }

  const description = draft.description.trim();
  return {
    ok: true,
    ticket: {
      id,
      subject: draft.subject.trim(),
      category: draft.category,
      description,
      status: 'OPEN',
      bookingId,
      createdAt,
      messages: [{
        id: `${id}-M1`,
        sender: 'professional',
        body: description,
        createdAt,
      }],
      feedback: null,
    },
  };
}

export function appendSupportPreviewReply(ticket, body, { id, createdAt }) {
  const message = typeof body === 'string' ? body.trim() : '';
  if (!ticket || !Array.isArray(ticket.messages)) {
    return { ok: false, error: 'This ticket is not available in the preview.' };
  }
  if (!['OPEN', 'ASSIGNED', 'IN_PROGRESS', 'WAITING_FOR_USER', 'REOPENED'].includes(ticket.status)) {
    return { ok: false, error: 'This ticket is not accepting replies.' };
  }
  if (!message || message.length > 1000) {
    return { ok: false, error: 'Enter a reply of 1,000 characters or fewer.' };
  }
  if (typeof id !== 'string' || !id || ticket.messages.some((item) => item.id === id)) {
    return { ok: false, error: 'A unique preview message reference is required.' };
  }
  if (!createdAt || Number.isNaN(Date.parse(createdAt))) {
    return { ok: false, error: 'A valid message time is required.' };
  }

  return {
    ok: true,
    ticket: {
      ...ticket,
      status: ticket.status === 'WAITING_FOR_USER' ? 'IN_PROGRESS' : ticket.status,
      messages: [
        ...ticket.messages,
        { id, sender: 'professional', body: message, createdAt },
      ],
    },
  };
}

export function submitSupportPreviewFeedback(ticket, { rating, comment = '', submittedAt }) {
  if (!ticket || !['RESOLVED', 'CLOSED'].includes(ticket.status)) {
    return { ok: false, error: 'Feedback is available after a ticket is resolved or closed.' };
  }
  if (ticket.feedback) {
    return { ok: false, error: 'Feedback has already been submitted for this ticket.' };
  }
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
    return { ok: false, error: 'Choose a rating from 1 to 5.' };
  }
  if (typeof comment !== 'string' || comment.trim().length > 500) {
    return { ok: false, error: 'Keep the optional comment to 500 characters or fewer.' };
  }
  if (!submittedAt || Number.isNaN(Date.parse(submittedAt))) {
    return { ok: false, error: 'A valid feedback time is required.' };
  }

  return {
    ok: true,
    ticket: {
      ...ticket,
      feedback: {
        rating,
        comment: comment.trim(),
        submittedAt,
      },
    },
  };
}

export function normalizeSupportArticle(item = {}) {
  const paragraphs = Array.isArray(item.body)
    ? item.body.filter((p) => typeof p === 'string' && p.trim())
    : (typeof item.content === 'string'
      ? item.content.split(/\n{2,}|\r?\n/).map((p) => p.trim()).filter(Boolean)
      : []);

  return {
    id: String(item.id || ''),
    title: String(item.title || 'Help article'),
    category: String(item.category || item.categoryName || 'General'),
    categoryId: item.categoryId || null,
    summary: String(item.summary || paragraphs[0] || ''),
    body: paragraphs,
    revision: item.revision || null,
    version: item.version,
  };
}

export function normalizeSupportMessage(item = {}) {
  const senderRole = String(item.sender || item.senderRole || '').toLowerCase();
  const sender = senderRole === 'professional' || senderRole === 'provider' || senderRole === 'user'
    ? 'professional'
    : 'support';

  return {
    id: String(item.id || ''),
    sequence: item.sequence ?? null,
    sender,
    body: String(item.body || ''),
    createdAt: item.createdAt || item.sentAt || new Date().toISOString(),
    fileIds: Array.isArray(item.fileIds) ? item.fileIds : [],
  };
}

export function normalizeSupportReferral(item = {}) {
  return {
    id: String(item.id || ''),
    ticketId: String(item.ticketId || ''),
    caseType: item.caseType ? String(item.caseType) : null,
    state: String(item.state || 'REFERRED'),
    createdAt: item.createdAt || null,
    updatedAt: item.updatedAt || null,
  };
}

export function normalizeSupportTicket(item = {}) {
  const source = item?.ticket || item || {};
  return {
    id: String(source.id || ''),
    subject: String(source.subject || 'Support ticket'),
    category: String(source.category || source.categoryName || 'Other'),
    categoryId: source.categoryId || null,
    description: String(source.description || ''),
    status: String(source.status || 'OPEN'),
    bookingId: source.bookingId || null,
    createdAt: source.createdAt || new Date().toISOString(),
    updatedAt: source.updatedAt || source.createdAt || null,
    version: source.version,
    messages: Array.isArray(source.messages)
      ? source.messages.map(normalizeSupportMessage)
      : [],
    referrals: Array.isArray(source.referrals)
      ? source.referrals.map(normalizeSupportReferral)
      : [],
    feedback: source.feedback || null,
  };
}
