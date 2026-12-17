import assert from 'node:assert/strict';
import test from 'node:test';
import {
  MAX_VERIFICATION_FILE_SIZE,
  createVerificationApi,
  createVerificationSubmissionPreview,
  getVerificationStatus,
  normalizeVerificationResponse,
  normalizeVerificationStatus,
  updateVerificationDraft,
  validateVerificationDocument,
  validateVerificationSubmission,
} from './verification.js';

test('accepts supported document MIME types and extensions', () => {
  assert.equal(validateVerificationDocument({
    name: 'identity.pdf',
    mimeType: 'application/pdf',
    size: 1024,
    uri: 'file:///identity.pdf',
  }), '');
  assert.equal(validateVerificationDocument({
    name: 'certificate.jpeg',
    mimeType: 'application/octet-stream',
    size: 1024,
    uri: 'file:///certificate.jpeg',
  }), '');
});

test('rejects unsupported and oversized verification files', () => {
  assert.equal(validateVerificationDocument({
    name: 'identity.docx',
    mimeType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  }), 'Choose a PDF, JPG, or PNG document.');
  assert.equal(validateVerificationDocument({
    name: 'identity.pdf',
    mimeType: 'application/x-msdownload',
  }), 'Choose a PDF, JPG, or PNG document.');
  assert.equal(validateVerificationDocument({
    name: 'large.pdf',
    mimeType: 'application/pdf',
    size: MAX_VERIFICATION_FILE_SIZE + 1,
    uri: 'file:///large.pdf',
  }), 'Choose a file smaller than 10 MB.');
  assert.equal(validateVerificationDocument({
    name: 'identity.pdf',
    mimeType: 'application/pdf',
    size: 1024,
  }), 'The selected file could not be accessed. Choose it again.');
});

test('requires a legal name and both verification documents', () => {
  assert.deepEqual(validateVerificationSubmission({
    legalName: ' ',
    identityDocument: null,
    tradeCertificate: null,
  }), {
    legalName: 'Enter your legal name as it appears on your documents.',
    identityDocument: 'Choose an identity document.',
    tradeCertificate: 'Choose a trade qualification document.',
  });
});

test('exposes clear verification states without treating local preview as a real submission', () => {
  assert.equal(getVerificationStatus('pending').label, 'Pending review');
  assert.equal(getVerificationStatus('correction_requested').label, 'Correction requested');
  assert.match(
    getVerificationStatus('preview_submitted').description,
    /no documents were uploaded/i,
  );
  assert.equal(getVerificationStatus('approved').tone, 'success');
  assert.equal(getVerificationStatus('rejected').label, 'Not approved');
  assert.equal(getVerificationStatus('unexpected').label, 'Status unavailable');
});

test('verification document or name changes clear stale review states', () => {
  const verification = {
    legalName: 'Nimal Perera',
    identityDocument: { name: 'identity.pdf' },
    tradeCertificate: { name: 'certificate.pdf' },
    status: 'approved',
  };
  const updated = updateVerificationDraft(verification, {
    tradeCertificate: { name: 'replacement.pdf' },
  });
  assert.equal(updated.status, 'draft');
  assert.equal(verification.status, 'approved');

  const cleared = updateVerificationDraft(updated, {
    identityDocument: null,
    tradeCertificate: null,
  });
  assert.equal(cleared.status, 'not_submitted');
});

test('verification preview submission validates and records only a local preview status', () => {
  const verification = {
    identityDocument: { name: 'identity.pdf' },
    tradeCertificate: { name: 'certificate.pdf' },
    status: 'draft',
  };
  assert.deepEqual(createVerificationSubmissionPreview(verification, ' '), {
    ok: false,
    errors: {
      legalName: 'Enter your legal name as it appears on your documents.',
    },
  });

  const result = createVerificationSubmissionPreview(verification, '  Nimal Perera  ');
  assert.equal(result.ok, true);
  assert.equal(result.verification.legalName, 'Nimal Perera');
  assert.equal(result.verification.status, 'preview_submitted');
  assert.equal(verification.status, 'draft');
});

test('normalizeVerificationStatus and normalizeVerificationResponse map backend statuses and notes', () => {
  assert.equal(normalizeVerificationStatus('PENDING_REVIEW'), 'pending');
  assert.equal(normalizeVerificationStatus('CORRECTION_REQUESTED'), 'correction_requested');
  assert.equal(normalizeVerificationStatus('APPROVED'), 'approved');
  assert.equal(normalizeVerificationStatus('REJECTED'), 'rejected');

  const normalized = normalizeVerificationResponse({
    id: 'ver-1',
    legalName: 'Nimal Perera',
    status: 'CORRECTION_REQUESTED',
    correctionNotes: 'Please upload a clearer trade certificate.',
    identityFileId: 'file-id-1',
    identityFileName: 'nic.pdf',
    tradeCertificateFileId: 'file-trade-2',
    tradeCertificateFileName: 'nvq.pdf',
    version: 3,
  });

  assert.equal(normalized.status, 'correction_requested');
  assert.equal(normalized.reviewNotes, 'Please upload a clearer trade certificate.');
  assert.equal(normalized.identityDocument.name, 'nic.pdf');
  assert.equal(normalized.tradeCertificateFileId, 'file-trade-2');
  assert.equal(normalized.version, 3);
});

test('createVerificationApi validates required file IDs and forwards status and submit calls', async () => {
  const calls = [];
  const api = createVerificationApi({
    get: (...args) => {
      calls.push({ method: 'get', args });
      return Promise.resolve({});
    },
    post: (...args) => {
      calls.push({ method: 'post', args });
      return Promise.resolve({});
    },
  });

  assert.throws(() => api.submit({ legalName: 'Nimal', identityFileId: '', tradeCertificateFileId: 'f2' }), TypeError);
  await api.getStatus();
  await api.submit({
    legalName: ' Nimal Perera ',
    identityFileId: 'file-1',
    tradeCertificateFileId: 'file-2',
    expectedVersion: 2,
  });

  assert.equal(calls[0].method, 'get');
  assert.equal(calls[0].args[0], 'professionals/me/verification');
  assert.equal(calls[1].method, 'post');
  assert.equal(calls[1].args[0], 'professionals/me/verification');
  assert.deepEqual(calls[1].args[1], {
    legalName: 'Nimal Perera',
    identityFileId: 'file-1',
    tradeCertificateFileId: 'file-2',
    expectedVersion: 2,
  });
});
