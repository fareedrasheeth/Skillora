import assert from 'node:assert/strict';
import test from 'node:test';
import {
  createRegistrationPreviewProfile,
  validateProfessionalRegistration,
} from './validation.js';
import {
  createVacancyApplicationPreview,
  compareSkills,
  getMatchedVacancies,
  getMatchingTrainingResources,
  getProfileSkillIds,
  sampleTrainingResources,
  sampleVacancies,
} from './career.js';
import {
  createVerificationSubmissionPreview,
  validateVerificationDocument,
} from './verification.js';
import { calculateQuoteTotal, getQuoteStatus, validateQuote } from './quotes.js';
import {
  getAvailableRescheduleTimes,
  initialAvailability,
  initialScheduleEvents,
  isWithinAvailability,
  validateAvailability,
} from './schedule.js';
import {
  appendSupportPreviewReply,
  createSupportPreviewTicket,
  getSupportBookingContext,
} from './support.js';
import { calculateEarningsSummary, sampleCompletedJobs } from './completedJobs.js';
import { initialWorkOrders, submitWorkCompletionPreview } from './workOrders.js';

test('professional frontend preview journey covers the Sundhoos feature handoffs', () => {
  const registration = {
    fullName: 'Nimal Perera',
    email: 'nimal@example.com',
    phone: '+94 77 555 0186',
    password: 'example-password',
    trade: 'AC technician',
  };
  assert.deepEqual(validateProfessionalRegistration(registration), {});

  const registrationPreview = createRegistrationPreviewProfile(registration);
  assert.equal(registrationPreview.ok, true);
  assert.equal('password' in registrationPreview.profile, false);

  const skillIds = getProfileSkillIds(['AC servicing', 'Leak testing']);
  assert.deepEqual(skillIds, ['ac_servicing', 'leak_testing']);
  const identityDocument = {
    name: 'identity.pdf',
    mimeType: 'application/pdf',
    size: 1024,
    uri: 'file:///preview/identity.pdf',
  };
  const tradeCertificate = {
    name: 'trade.pdf',
    mimeType: 'application/pdf',
    size: 1024,
    uri: 'file:///preview/trade.pdf',
  };
  assert.equal(validateVerificationDocument(identityDocument), '');
  const verification = createVerificationSubmissionPreview({
    legalName: registration.fullName,
    identityDocument,
    tradeCertificate,
    status: 'draft',
  }, registrationPreview.profile.fullName);
  assert.equal(verification.ok, true);
  assert.equal(verification.verification.status, 'preview_submitted');

  const quote = {
    items: [
      { id: 'labour', description: 'Inspection and labour', amount: '3,000' },
      { id: 'parts', description: 'Drain hose and fittings', amount: '1,500' },
    ],
    warranty: '30 days',
  };
  assert.deepEqual(validateQuote(quote), {});
  assert.equal(calculateQuoteTotal(quote.items), 4500);
  assert.equal(getQuoteStatus('preview_prepared').label, 'Preview quote prepared');
  assert.deepEqual(validateAvailability(initialAvailability), {});

  const booking = initialScheduleEvents.find((event) => event.id === initialWorkOrders[0].id);
  assert.equal(isWithinAvailability(booking, initialAvailability), true);
  assert.ok(getAvailableRescheduleTimes(
    booking,
    initialAvailability,
    initialScheduleEvents,
  ).includes('09:00'));

  const vacancy = sampleVacancies[0];
  const comparison = compareSkills(skillIds, vacancy.requiredSkills, vacancy.preferredSkills);
  assert.equal(comparison.dataStatus, 'AVAILABLE');
  assert.deepEqual(
    getMatchedVacancies(sampleVacancies, skillIds).map((item) => item.id),
    [vacancy.id],
  );
  assert.deepEqual(
    getMatchingTrainingResources(sampleTrainingResources, comparison).map((item) => item.id),
    ['TR-001'],
  );
  const application = createVacancyApplicationPreview(
    vacancy,
    { fullName: registration.fullName },
    { motivation: 'Six years of HVAC service and repair experience.' },
    { id: 'APP-JOURNEY-1', createdAt: '2026-12-15T10:00:00.000Z' },
  );
  assert.equal(application.ok, true);

  const completion = submitWorkCompletionPreview(
    initialWorkOrders[0],
    { summary: 'Inspected unit and replaced the drain hose.', partsUsed: 'Drain hose' },
    {
      name: 'service-report.pdf',
      mimeType: 'application/pdf',
      size: 1024,
      uri: 'file:///preview/service-report.pdf',
    },
    '2026-12-15T10:10:00.000Z',
  );
  assert.equal(completion.ok, true);
  assert.equal(calculateEarningsSummary(sampleCompletedJobs).jobCount, 18);

  const bookingContext = getSupportBookingContext(
    initialScheduleEvents,
    completion.workOrder.id,
  );
  assert.deepEqual(bookingContext, {
    id: completion.workOrder.id,
    title: initialScheduleEvents.find((event) => event.id === completion.workOrder.id).title,
  });
  const ticket = createSupportPreviewTicket({
    subject: 'Help with a booking',
    category: 'Bookings',
    description: 'Please help me review this sample booking.',
  }, {
    id: 'SUP-JOURNEY-1',
    createdAt: '2026-12-15T10:20:00.000Z',
    bookingId: bookingContext.id,
  });
  assert.equal(ticket.ok, true);
  assert.equal(ticket.ticket.bookingId, completion.workOrder.id);
  const reply = appendSupportPreviewReply(
    ticket.ticket,
    'Please review this sample booking reference.',
    { id: 'SUP-JOURNEY-1-M2', createdAt: '2026-12-15T10:30:00.000Z' },
  );
  assert.equal(reply.ok, true);
  assert.equal(reply.ticket.messages.length, 2);
});
