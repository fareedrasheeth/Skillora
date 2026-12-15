export class ApiError extends Error {
  constructor({ status, code, message, fieldErrors, requestId }) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.fieldErrors = fieldErrors;
    this.requestId = requestId;
  }
}

function isFormData(value) {
  return typeof FormData !== 'undefined' && value instanceof FormData;
}

function resolveUrl(baseUrl, path) {
  return `${baseUrl.replace(/\/+$/, '')}/${path.replace(/^\/+/, '')}`;
}

export function createApiClient({
  baseUrl,
  getAccessToken,
  fetchImpl = globalThis.fetch,
}) {
  if (typeof baseUrl !== 'string' || baseUrl.trim() === '') {
    throw new TypeError('An API base URL is required.');
  }

  if (typeof fetchImpl !== 'function') {
    throw new TypeError('A Fetch-compatible implementation is required.');
  }

  async function request(path, options = {}) {
    const {
      body,
      headers: suppliedHeaders,
      method = 'GET',
      ...fetchOptions
    } = options;
    const headers = new Headers(suppliedHeaders);
    let requestBody = body;

    if (body !== undefined && body !== null && typeof body === 'object' && !isFormData(body)) {
      headers.set('Content-Type', 'application/json');
      requestBody = JSON.stringify(body);
    }

    if (getAccessToken) {
      const accessToken = await getAccessToken();
      if (accessToken) {
        headers.set('Authorization', `Bearer ${accessToken}`);
      }
    }

    const response = await fetchImpl(resolveUrl(baseUrl, path), {
      ...fetchOptions,
      method,
      headers,
      body: requestBody,
    });

    const contentType = response.headers.get('content-type') || '';
    const data = response.status === 204
      ? null
      : contentType.includes('json')
        ? await response.json()
        : await response.text();

    if (!response.ok) {
      const errorBody = data && typeof data === 'object' ? data : {};
      throw new ApiError({
        status: response.status,
        code: errorBody.code || 'HTTP_ERROR',
        message: errorBody.message || `Request failed with status ${response.status}.`,
        fieldErrors: errorBody.fieldErrors || {},
        requestId: errorBody.requestId,
      });
    }

    return data;
  }

  return {
    request,
    get: (path, options) => request(path, { ...options, method: 'GET' }),
    post: (path, body, options) => request(path, { ...options, method: 'POST', body }),
    put: (path, body, options) => request(path, { ...options, method: 'PUT', body }),
    patch: (path, body, options) => request(path, { ...options, method: 'PATCH', body }),
    delete: (path, options) => request(path, { ...options, method: 'DELETE' }),
  };
}
