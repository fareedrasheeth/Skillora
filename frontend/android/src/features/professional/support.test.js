import assert from 'node:assert/strict';
import test from 'node:test';
import {
  appendSupportPreviewReply,
  createSupportPreviewTicket,
  getSupportBookingContext,
  normalizeSupportArticle,
  normalizeSupportMessage,
  normalizeSupportReferral,
  normalizeSupportTicket,
  sampleSupportArticles,
  sampleSupportTickets,
  searchSupportArticles,
  submitSupportPreviewFeedback,
  validateSupportTicketDraft,
} from './support.js';
import { initialScheduleEvents } from './schedule.js';

test('help search matches article titles and body text without case sensitivity', () => {
  assert.deepEqual(
    searchSupportArticles(sampleSupportArticles, 'IDENTITY DOCUMENTS').map((article) => article.id),
    ['verification-help'],
  );
  assert.deepEqual(
    searchSupportArticles(sampleSupportArticles, '').map((article) => article.id),
    sampleSupportArticles.map((article) => article.id),
  );
});

test('ticket validation requires a supported category and bounded subject and description', () => {
  assert.deepEqual(validateSupportTicketDraft({
    subject: 'Hi',
    category: 'Unknown',
    description: 'Short',
  }), {
    subject: 'Enter a subject with at least 3 characters.',
    category: 'Choose a support category.',
    description: 'Describe the issue in at least 10 characters.',
  });
  assert.deepEqual(validateSupportTicketDraft({
    subject: 'Booking issue',
    category: 'Bookings',
    description: 'I need help with a booking.',
  }), {});
});

test('professional support journey creates a linked ticket and replies to a waiting ticket', () => {
  const result = createSupportPreviewTicket({
    subject: 'Booking time question',
    category: 'Bookings',
    description: 'I need help checking this visit time.',
  }, {
    id: 'SUP-3001',
    createdAt: '2026-12-15T10:00:00.000Z',
    bookingId: 'BOOK-101',
  });

  assert.equal(result.ok, true);
  assert.equal(result.ticket.status, 'OPEN');
  assert.equal(result.ticket.bookingId, 'BOOK-101');
  assert.equal(result.ticket.messages[0].body, result.ticket.description);

  const waitingTicket = sampleSupportTickets.find((ticket) => ticket.status === 'WAITING_FOR_USER');
  const reply = appendSupportPreviewReply(
    waitingTicket,
    'The reference is VR-708.',
    { id: 'SUP-2405-M3', createdAt: '2026-12-15T10:10:00.000Z' },
  );
  assert.equal(reply.ok, true);
  assert.equal(reply.ticket.status, 'IN_PROGRESS');
  assert.equal(reply.ticket.messages.at(-1).body, 'The reference is VR-708.');
});

test('booking support context exposes only known booking references', () => {
  assert.deepEqual(getSupportBookingContext(initialScheduleEvents, 'BK-1842'), {
    id: 'BK-1842',
    title: 'AC repair',
  });
  assert.equal(getSupportBookingContext(initialScheduleEvents, 'blocked-wed-morning'), null);
  assert.equal(getSupportBookingContext(initialScheduleEvents, 'BK-MISSING'), null);
  assert.equal(getSupportBookingContext(initialScheduleEvents, ['BK-1842']), null);
});

test('ticket feedback is available once only after resolution', () => {
  const resolvedTicket = sampleSupportTickets.find((ticket) => ticket.status === 'RESOLVED');
  const result = submitSupportPreviewFeedback(resolvedTicket, {
    rating: 5,
    comment: 'Clear guidance.',
    submittedAt: '2026-12-15T10:20:00.000Z',
  });

  assert.equal(result.ok, true);
  assert.equal(result.ticket.feedback.rating, 5);
  assert.equal(submitSupportPreviewFeedback(result.ticket, {
    rating: 4,
    submittedAt: '2026-12-15T10:21:00.000Z',
  }).ok, false);
  assert.equal(submitSupportPreviewFeedback(sampleSupportTickets[0], {
    rating: 5,
    submittedAt: '2026-12-15T10:21:00.000Z',
  }).ok, false);
});

test('support normalizers map articles, messages, referrals, and nested ticket payloads', () => {
  const article = normalizeSupportArticle({
    id: 'HELP-10',
    title: 'Using schedule controls',
    categoryName: 'Schedule & bookings',
    content: 'First paragraph.\n\nSecond paragraph.',
  });
  assert.deepEqual(article.body, ['First paragraph.', 'Second paragraph.']);
  assert.equal(article.category, 'Schedule & bookings');

  assert.equal(normalizeSupportMessage({ id: 'M-1', senderRole: 'PROVIDER', body: 'Hello' }).sender, 'professional');
  assert.equal(normalizeSupportMessage({ id: 'M-2', senderRole: 'SUPPORT_AGENT', body: 'Hi' }).sender, 'support');

  const referral = normalizeSupportReferral({
    id: 'REF-1',
    ticketId: 'SUP-9',
    caseType: 'VERIFICATION_REVIEW',
    state: 'REFERRED',
    internalAdminNotes: 'Should never be retained',
  });
  assert.deepEqual(referral, {
    id: 'REF-1',
    ticketId: 'SUP-9',
    caseType: 'VERIFICATION_REVIEW',
    state: 'REFERRED',
    createdAt: null,
    updatedAt: null,
  });

  const ticket = normalizeSupportTicket({
    ticket: {
      id: 'SUP-9',
      subject: 'Verification review',
      categoryName: 'Verification',
      status: 'REFERRED_TO_ADMIN',
      messages: [{ id: 'M-1', senderRole: 'SUPPORT_AGENT', body: 'Escalated.' }],
      referrals: [referral],
    },
  });
  assert.equal(ticket.id, 'SUP-9');
  assert.equal(ticket.status, 'REFERRED_TO_ADMIN');
  assert.equal(ticket.messages[0].sender, 'support');
  assert.equal(ticket.referrals.length, 1);
});
