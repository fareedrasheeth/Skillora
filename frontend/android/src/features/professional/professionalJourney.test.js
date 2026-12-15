import assert from 'node:assert/strict';
import test from 'node:test';
import { validateProfessionalRegistration } from './validation.js';
import {
  getProfileSkillIds,
  createVacancyApplicationPreview,
  sampleVacancies,
  compareSkills,
} from './career.js';
import { validateVerificationSubmission } from './verification.js';
import { calculateQuoteTotal, validateQuote } from './quotes.js';
import { initialAvailability, validateAvailability } from './schedule.js';
import { createSupportPreviewTicket } from './support.js';
import { initialWorkOrders, submitWorkCompletionPreview } from './workOrders.js';

test('professional client preview journey validates the key Sundhoos feature handoffs', () => {
  const registration = {
    fullName: 'Nimal Perera',
    email: 'nimal@example.com',
    phone: '+94 77 555 0186',
    password: 'example-password',
    trade: 'AC technician',
  };
  assert.deepEqual(validateProfessionalRegistration(registration), {});

  const skillIds = getProfileSkillIds(['AC servicing', 'Leak testing']);
  assert.deepEqual(skillIds, ['ac_servicing', 'leak_testing']);
  assert.deepEqual(validateVerificationSubmission({
    legalName: registration.fullName,
    identityDocument: { name: 'identity.pdf', mimeType: 'application/pdf', size: 1024 },
    tradeCertificate: { name: 'trade.pdf', mimeType: 'application/pdf', size: 1024 },
  }), {});

  const quote = {
    items: [
      { id: 'labour', description: 'Inspection and labour', amount: '3,000' },
      { id: 'parts', description: 'Drain hose and fittings', amount: '1,500' },
    ],
    warranty: '30 days',
  };
  assert.deepEqual(validateQuote(quote), {});
  assert.equal(calculateQuoteTotal(quote.items), 4500);
  assert.deepEqual(validateAvailability(initialAvailability), {});

  const vacancy = sampleVacancies[0];
  const comparison = compareSkills(skillIds, vacancy.requiredSkills, vacancy.preferredSkills);
  assert.equal(comparison.dataStatus, 'AVAILABLE');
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

  const ticket = createSupportPreviewTicket({
    subject: 'Help with a booking',
    category: 'Bookings',
    description: 'Please help me review this sample booking.',
  }, {
    id: 'SUP-JOURNEY-1',
    createdAt: '2026-12-15T10:20:00.000Z',
    bookingId: initialWorkOrders[0].id,
  });
  assert.equal(ticket.ok, true);
  assert.equal(ticket.ticket.bookingId, completion.workOrder.id);
});
