import assert from 'node:assert/strict';
import test from 'node:test';
import {
  getVerificationStatus,
  MAX_VERIFICATION_FILE_SIZE,
  validateVerificationDocument,
  validateVerificationSubmission,
} from './verification.js';

test('accepts supported document MIME types and extensions', () => {
  assert.equal(validateVerificationDocument({
    name: 'identity.pdf',
    mimeType: 'application/pdf',
    size: 1024,
  }), '');
  assert.equal(validateVerificationDocument({
    name: 'certificate.jpeg',
    mimeType: 'application/octet-stream',
    size: 1024,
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
  }), 'Choose a file smaller than 10 MB.');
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
  assert.equal(getVerificationStatus('correction_requested').label, 'Correction requested');
  assert.match(
    getVerificationStatus('preview_submitted').description,
    /no documents were uploaded/i,
  );
  assert.equal(getVerificationStatus('approved').tone, 'success');
  assert.equal(getVerificationStatus('unexpected').label, 'Status unavailable');
});
