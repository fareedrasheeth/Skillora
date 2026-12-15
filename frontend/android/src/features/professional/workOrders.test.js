import assert from 'node:assert/strict';
import test from 'node:test';
import {
  appendWorkOrderPreviewMessage,
  initialWorkOrders,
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
