import assert from 'node:assert/strict';
import test from 'node:test';
import {
  appendWorkOrderPreviewMessage,
  createWorkOrdersApi,
  getCompletionReviewPresentation,
  getWorkOrderBookingDetails,
  initialWorkOrders,
  normalizeWorkOrder,
  normalizeWorkOrderMessage,
  submitWorkCompletionPreview,
  validateWorkCompletionDraft,
} from './workOrders.js';

test('work completion requires a clear summary and a supported evidence file', () => {
  assert.deepEqual(validateWorkCompletionDraft({
    summary: '',
    partsUsed: '',
  }, null), {
    summary: 'Describe the work performed in at least 10 characters.',
    evidence: 'Choose a PDF, JPG, or PNG evidence file.',
  });
  assert.deepEqual(validateWorkCompletionDraft({
    summary: 'Inspected unit and replaced drain hose.',
    partsUsed: '',
  }, {
    name: 'service-report.pdf',
    mimeType: 'application/pdf',
    size: 1024,
  }), {});
  assert.equal(validateWorkCompletionDraft({
    summary: 'Inspected unit and replaced drain hose.',
    partsUsed: '',
  }, {
    name: 'service-report.exe',
    mimeType: 'application/octet-stream',
    size: 1024,
  }).evidence, 'Choose a PDF, JPG, or PNG evidence file.');
  assert.equal(validateWorkCompletionDraft({
    summary: 'Inspected unit and replaced drain hose.',
    partsUsed: '',
  }, {
    name: 'service-report.pdf',
    mimeType: 'application/pdf',
    size: 10 * 1024 * 1024 + 1,
  }).evidence, 'Choose an evidence file smaller than 10 MB.');
});

test('work completion preview saves local evidence and prevents duplicate submission', () => {
  const workOrder = initialWorkOrders[0];
  const evidence = {
    name: 'service-report.pdf',
    mimeType: 'application/pdf',
    size: 1024,
    uri: 'file:///preview/service-report.pdf',
  };
  const result = submitWorkCompletionPreview(
    workOrder,
    { summary: 'Inspected unit and replaced drain hose.', partsUsed: 'Drain hose' },
    evidence,
    '2026-12-15T10:00:00.000Z',
  );
  assert.equal(result.ok, true);
  assert.equal(result.workOrder.status, 'AWAITING_REVIEW');
  assert.equal(result.workOrder.completionSubmission.agreedTotal, 4500);
  assert.equal(submitWorkCompletionPreview(
    result.workOrder,
    { summary: 'Another submission', partsUsed: '' },
    evidence,
    '2026-12-15T10:01:00.000Z',
  ).ok, false);
});

test('work completion review states present pending, correction, and approved outcomes', () => {
  const workOrder = initialWorkOrders[0];
  assert.equal(getCompletionReviewPresentation(workOrder).label, 'Not submitted');
  assert.deepEqual(getCompletionReviewPresentation({
    ...workOrder,
    status: 'AWAITING_REVIEW',
  }), {
    label: 'Awaiting customer review',
    tone: 'warning',
    description: 'Your completion submission is waiting for customer review.',
    correctionRequest: '',
  });
  assert.deepEqual(getCompletionReviewPresentation({
    ...workOrder,
    status: 'CORRECTION_REQUESTED',
    completionSubmission: { correctionRequest: 'Attach a clearer photo of the repaired part.' },
  }), {
    label: 'Correction requested',
    tone: 'danger',
    description: 'Update the work details or evidence requested below, then resubmit for review.',
    correctionRequest: 'Attach a clearer photo of the repaired part.',
  });
  assert.equal(getCompletionReviewPresentation({
    ...workOrder,
    status: 'COMPLETED',
  }).label, 'Customer approved completion');
});

test('work completion can be resubmitted after a correction request', () => {
  const workOrder = initialWorkOrders[0];
  const evidence = {
    name: 'service-report.pdf',
    mimeType: 'application/pdf',
    size: 1024,
    uri: 'file:///preview/service-report.pdf',
  };
  const correctedWorkOrder = {
    ...workOrder,
    status: 'CORRECTION_REQUESTED',
    completionSubmission: {
      summary: 'Inspected unit and replaced drain hose.',
      partsUsed: 'Drain hose',
      evidence,
      agreedTotal: 4500,
      submittedAt: '2026-12-15T10:00:00.000Z',
      revision: 1,
      correctionRequest: 'Attach a clearer photo of the repaired part.',
    },
  };
  const result = submitWorkCompletionPreview(
    correctedWorkOrder,
    { summary: 'Inspected unit and replaced drain hose with a clear photo.', partsUsed: 'Drain hose' },
    evidence,
    '2026-12-15T10:20:00.000Z',
  );

  assert.equal(result.ok, true);
  assert.equal(result.workOrder.status, 'AWAITING_REVIEW');
  assert.equal(result.workOrder.completionSubmission.revision, 2);
  assert.equal(result.workOrder.completionSubmission.correctionRequest, null);
});

test('work order conversation adds a local reply without altering another sender message', () => {
  const workOrder = initialWorkOrders[0];
  const result = appendWorkOrderPreviewMessage(
    workOrder,
    'I will be there at 1:30 PM.',
    'BK-1843-M2',
    '2026-12-15T10:10:00.000Z',
  );
  assert.equal(result.ok, true);
  assert.equal(result.workOrder.messages[0].sender, 'customer');
  assert.equal(result.workOrder.messages[1].sender, 'professional');
  assert.equal(workOrder.messages.length, 1);
});

test('work order replies reject unavailable orders and duplicate message references', () => {
  const unavailable = appendWorkOrderPreviewMessage(
    null,
    'Please confirm your arrival time.',
    'BK-9999-M1',
    '2026-12-15T10:10:00.000Z',
  );
  assert.deepEqual(unavailable, {
    ok: false,
    error: 'This work order is not available in the preview.',
  });

  const workOrder = initialWorkOrders[0];
  const duplicate = appendWorkOrderPreviewMessage(
    workOrder,
    'Please confirm your arrival time.',
    workOrder.messages[0].id,
    '2026-12-15T10:10:00.000Z',
  );
  assert.equal(duplicate.ok, false);
  assert.equal(workOrder.messages.length, 1);
});

test('work order details follow the current booking schedule and fall back when unlinked', () => {
  const workOrder = initialWorkOrders[0];
  const details = getWorkOrderBookingDetails(workOrder, [{
    id: workOrder.id,
    kind: 'booking',
    day: 'wed',
    date: '16',
    start: '14:30',
    end: '15:30',
    title: 'Inverter inspection',
    customer: 'Kavindi Silva',
    location: 'Delkanda',
    status: 'confirmed',
  }]);

  assert.equal(details.reference, workOrder.id);
  assert.equal(details.serviceDate, 'Wed, 16 December 2026');
  assert.equal(details.time, '14:30–15:30');
  assert.equal(details.status, 'confirmed');
  assert.equal(details.hasBooking, true);

  const fallback = getWorkOrderBookingDetails(workOrder, []);
  assert.equal(fallback.time, workOrder.time);
  assert.equal(fallback.hasBooking, false);
});

test('workOrders API adapter, normalization, and explicit bookingId linking work safely', async () => {
  const normalizedMsg = normalizeWorkOrderMessage({
    id: 'm1',
    senderRole: 'PROVIDER',
    body: 'On my way',
    sentAt: '2026-12-16T09:00:00.000Z',
  });
  assert.equal(normalizedMsg.sender, 'professional');

  const normalizedOrder = normalizeWorkOrder({
    id: 'WO-10',
    bookingId: 'BK-1842',
    conversationId: 'CONV-10',
    status: 'IN_PROGRESS',
    customerName: 'Anjali Fernando',
    area: 'Nugegoda',
    acceptedQuote: { total: 4500, warranty: '30 days', items: [] },
  });
  const linked = getWorkOrderBookingDetails(normalizedOrder, [
    {
      id: 'BK-1842',
      kind: 'booking',
      day: 'wed',
      date: '16',
      start: '10:00',
      end: '11:30',
      title: 'Split AC leak inspection',
      customer: 'Anjali Fernando',
      location: 'Nugegoda',
      status: 'confirmed',
    },
  ]);
  assert.equal(linked.reference, 'BK-1842');
  assert.equal(linked.hasBooking, true);

  const calls = [];
  const api = createWorkOrdersApi({
    get: (...args) => {
      calls.push({ method: 'get', args });
      return Promise.resolve({});
    },
    getPage: (...args) => {
      calls.push({ method: 'getPage', args });
      return Promise.resolve({ items: [] });
    },
    post: (...args) => {
      calls.push({ method: 'post', args });
      return Promise.resolve({});
    },
  });

  await api.list({ page: 0, size: 10 });
  await api.getById('WO-10');
  await api.startWork('WO-10', { expectedVersion: 1 });
  await api.listMessages('CONV-10', { page: 0, size: 25 });
  await api.sendMessage('CONV-10', { body: 'Arriving soon' });
  await api.submitCompletion('WO-10', {
    summary: 'Completed AC drain cleaning.',
    partsUsed: 'Drain hose',
    evidenceFileId: 'file-99',
    agreedTotal: 4500,
    expectedVersion: 2,
  });

  assert.equal(calls[0].args[0], 'professionals/me/work-orders');
  assert.equal(calls[1].args[0], 'work-orders/WO-10');
  assert.equal(calls[2].args[0], 'work-orders/WO-10/start');
  assert.equal(calls[3].args[0], 'conversations/CONV-10/messages');
  assert.equal(calls[4].args[0], 'conversations/CONV-10/messages');
  assert.equal(calls[5].args[0], 'work-orders/WO-10/completion');
});
