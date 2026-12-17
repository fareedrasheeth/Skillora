/**
 * Skillora Protected File Upload Helper (@skillora/shared)
 * Supports multipart uploads with validation, progress reporting, and retry.
 */

import { ApiError, createIdempotencyKey } from './api.js';

export const FILE_UPLOAD_PURPOSES = Object.freeze({
  SERVICE_REQUEST: 'SERVICE_REQUEST',
  WARRANTY_EVIDENCE: 'WARRANTY_EVIDENCE',
  DISPUTE_EVIDENCE: 'DISPUTE_EVIDENCE',
  SUPPORT_ATTACHMENT: 'SUPPORT_ATTACHMENT',
  SERVICE_CHAT_ATTACHMENT: 'SERVICE_CHAT_ATTACHMENT',
  PROFESSIONAL_VERIFICATION: 'PROFESSIONAL_VERIFICATION',
  PORTFOLIO_EVIDENCE: 'PORTFOLIO_EVIDENCE',
  WORK_COMPLETION_EVIDENCE: 'WORK_COMPLETION_EVIDENCE',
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
  } = {},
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

function isRetryableUploadError(error) {
  if (!error || (typeof error === 'object' && error.name === 'AbortError')) {
    return false;
  }

  if (error.code === 'AUTH_TOKEN_ERROR') {
    return false;
  }

  return error.status === 0 || error.status >= 500;
}

export async function uploadProtectedFiles(
  apiClient,
  {
    files,
    purpose,
    endpoint = '/files',
    extraFields = {},
    idempotencyKey,
    onProgress,
    maxRetries = 0,
    signal,
  } = {},
) {
  if (!apiClient || typeof apiClient.upload !== 'function') {
    throw new TypeError('An API client with an upload method is required.');
  }

  const formData = buildMultipartFormData({ files, purpose, extraFields });
  const operationKey = idempotencyKey || createIdempotencyKey(`upload-${purpose.toLowerCase()}`);

  onProgress?.({ progress: 0, attempt: 1 });

  let lastError;
  for (let attempt = 1; attempt <= maxRetries + 1; attempt += 1) {
    try {
      const response = await apiClient.upload(endpoint, formData, {
        idempotent: true,
        idempotencyKey: operationKey,
        idempotencyOperation: `upload-${purpose.toLowerCase()}`,
        signal,
      });

      onProgress?.({ progress: 1, attempt });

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
    } catch (error) {
      lastError = error;
      if (attempt > maxRetries || !isRetryableUploadError(error)) {
        throw error;
      }
      onProgress?.({ progress: 0, attempt: attempt + 1, retrying: true });
    }
  }

  throw lastError;
}
