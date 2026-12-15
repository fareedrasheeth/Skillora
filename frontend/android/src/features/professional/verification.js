const allowedMimeTypes = new Set([
  'application/pdf',
  'image/jpeg',
  'image/png',
]);

const allowedExtensions = new Set(['pdf', 'jpg', 'jpeg', 'png']);

export const MAX_VERIFICATION_FILE_SIZE = 10 * 1024 * 1024;

export function validateVerificationDocument(asset) {
  if (!asset || typeof asset.name !== 'string') {
    return 'The selected file could not be accessed. Choose it again.';
  }

  const extension = asset.name?.split('.').pop()?.toLowerCase();
  const mimeType = asset.mimeType?.toLowerCase() || '';
  const hasAllowedType = allowedMimeTypes.has(mimeType)
    || ((!mimeType || mimeType === 'application/octet-stream')
      && allowedExtensions.has(extension));

  if (!hasAllowedType) {
    return 'Choose a PDF, JPG, or PNG document.';
  }

  if (typeof asset.uri !== 'string' || !asset.uri) {
    return 'The selected file could not be accessed. Choose it again.';
  }

  if (typeof asset.size === 'number' && asset.size > MAX_VERIFICATION_FILE_SIZE) {
    return 'Choose a file smaller than 10 MB.';
  }

  return '';
}

export function validateVerificationSubmission({ legalName, identityDocument, tradeCertificate }) {
  const errors = {};

  if (!legalName?.trim()) {
    errors.legalName = 'Enter your legal name as it appears on your documents.';
  }
  if (!identityDocument) {
    errors.identityDocument = 'Choose an identity document.';
  }
  if (!tradeCertificate) {
    errors.tradeCertificate = 'Choose a trade qualification document.';
  }

  return errors;
}

export function updateVerificationDraft(verification, updates) {
  const updated = { ...verification, ...updates };
  const hasDocuments = Boolean(updated.identityDocument || updated.tradeCertificate);

  return {
    ...updated,
    status: hasDocuments ? 'draft' : 'not_submitted',
  };
}

export function createVerificationSubmissionPreview(verification, legalName) {
  const errors = validateVerificationSubmission({
    legalName,
    identityDocument: verification.identityDocument,
    tradeCertificate: verification.tradeCertificate,
  });

  if (Object.keys(errors).length > 0) {
    return { ok: false, errors };
  }

  return {
    ok: true,
    verification: {
      ...verification,
      legalName: legalName.trim(),
      status: 'preview_submitted',
    },
  };
}

export function getVerificationStatus(status) {
  const statuses = {
    not_submitted: {
      label: 'Not submitted',
      description: 'Add both documents to prepare a verification submission.',
      tone: 'muted',
    },
    draft: {
      label: 'Draft ready',
      description: 'Your selected files are on this device only and have not been sent.',
      tone: 'warning',
    },
    preview_submitted: {
      label: 'Preview submitted',
      description: 'Preview only. No documents were uploaded and no review was requested.',
      tone: 'warning',
    },
    pending: {
      label: 'Pending review',
      description: 'Your documents are awaiting review.',
      tone: 'warning',
    },
    correction_requested: {
      label: 'Correction requested',
      description: 'Review the request and replace the document that needs correction.',
      tone: 'danger',
    },
    approved: {
      label: 'Approved',
      description: 'Your submitted documents have been approved.',
      tone: 'success',
    },
    rejected: {
      label: 'Not approved',
      description: 'Your submitted documents were not approved. Review the available next steps.',
      tone: 'danger',
    },
  };

  return statuses[status] || {
    label: 'Status unavailable',
    description: 'The verification status could not be determined.',
    tone: 'danger',
  };
}
