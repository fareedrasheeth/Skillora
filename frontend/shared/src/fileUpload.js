/**
 * Skillora Protected File Upload Helper (@skillora/shared)
 * Supports multipart uploads for service request photos, warranty/rework/dispute
 * evidence, and support ticket attachments.
 */

import { ApiError } from './apiClient.js';

export const FILE_UPLOAD_PURPOSES = Object.freeze({
  SERVICE_REQUEST: 'SERVICE_REQUEST',
  WARRANTY_EVIDENCE: 'WARRANTY_EVIDENCE',
  DISPUTE_EVIDENCE: 'DISPUTE_EVIDENCE',
  SUPPORT_ATTACHMENT: 'SUPPORT_ATTACHMENT',
  SERVICE_CHAT_ATTACHMENT: 'SERVICE_CHAT_ATTACHMENT',
});

export const DEFAULT_MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024; // 10 MB
export const DEFAULT_ALLOWED_MIME_TYPES = Object.freeze([
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
  'application/pdf',
]);

export function validateUploadFile(
  file,
  {
    maxSizeBytes = DEFAULT_MAX_FILE_SIZE_BYTES,
    allowedMimeTypes = DEFAULT_ALLOWED_MIME_TYPES,
  } = {}
) {
  if (!file || (!file.uri && !(typeof Blob !== 'undefined' && file instanceof Blob))) {
    return { valid: false, reason: 'Invalid file reference' };
  }

  const mimeType = (file.mimeType || file.type || '').toLowerCase();
  if (mimeType && allowedMimeTypes.length > 0 && !allowedMimeTypes.includes(mimeType)) {
    return { valid: false, reason: `Unsupported file type: ${mimeType}` };
  }

  const size = file.fileSize ?? file.size;
  if (typeof size === 'number' && size > maxSizeBytes) {
    const maxMb = Math.round(maxSizeBytes / (1024 * 1024));
    return { valid: false, reason: `File exceeds ${maxMb} MB limit` };
  }

  return { valid: true, reason: null };
}

export function buildMultipartFormData({
  files = [],
  purpose,
  extraFields = {},
  FormDataImpl = globalThis.FormData,
} = {}) {
  if (!purpose || !Object.values(FILE_UPLOAD_PURPOSES).includes(purpose)) {
    throw new ApiError({
      status: 400,
      code: 'INVALID_FILE_PURPOSE',
      message: `Valid upload purpose is required (${Object.values(FILE_UPLOAD_PURPOSES).join(', ')})`,
    });
  }

  if (!Array.isArray(files) || files.length === 0) {
    throw new ApiError({
      status: 400,
      code: 'NO_FILES_SELECTED',
      message: 'At least one file is required for upload',
    });
  }

  const formData = new FormDataImpl();
  formData.append('purpose', purpose);

  for (const [key, value] of Object.entries(extraFields)) {
    if (value !== undefined && value !== null) {
      formData.append(key, String(value));
    }
  }

  files.forEach((file, index) => {
    const validation = validateUploadFile(file);
    if (!validation.valid) {
      throw new ApiError({
        status: 400,
        code: 'INVALID_UPLOAD_FILE',
        message: validation.reason,
      });
    }

    if (typeof Blob !== 'undefined' && file instanceof Blob) {
      formData.append('files', file, file.name || `upload-${index + 1}`);
    } else {
      formData.append('files', {
        uri: file.uri,
        name: file.fileName || file.name || `attachment-${index + 1}.jpg`,
        type: file.mimeType || file.type || 'image/jpeg',
      });
    }
  });

  return formData;
}

export async function uploadProtectedFiles(
  apiClient,
  {
    files,
    purpose,
    endpoint = '/files',
    extraFields = {},
    idempotencyKey,
  } = {}
) {
  const formData = buildMultipartFormData({ files, purpose, extraFields });
  const response = await apiClient.post(endpoint, formData, {
    idempotent: true,
    idempotencyKey,
    idempotencyOperation: `upload-${purpose.toLowerCase()}`,
  });

  const items = Array.isArray(response?.items)
    ? response.items
    : Array.isArray(response)
      ? response
      : response
        ? [response]
        : [];

  return {
    files: items,
    fileIds: items.map((item) => item.id || item.fileId).filter(Boolean),
  };
}
