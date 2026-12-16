export class ApiError extends Error {
  constructor({
    status = 0,
    code = 'API_ERROR',
    message,
    fieldErrors = {},
    requestId,
    cause,
  }) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.fieldErrors = fieldErrors;
    this.requestId = requestId;
    this.cause = cause;
  }
}

export function mapApiErrorToForm(error, fieldNames) {
  if (!Array.isArray(fieldNames)
    || fieldNames.some((field) => typeof field !== 'string' || !field.trim())) {
    throw new TypeError('Form field names must be provided as an array of non-empty strings.');
  }

  if (error && typeof error === 'object' && error.name === 'AbortError') {
    throw error;
  }

  const isApiError = error instanceof ApiError;
  const knownFields = new Set(fieldNames);
  const serverFieldErrors = isApiError
    && error.fieldErrors
    && typeof error.fieldErrors === 'object'
    && !Array.isArray(error.fieldErrors)
    ? error.fieldErrors
    : {};
  const fieldErrors = Object.fromEntries(
    Object.entries(serverFieldErrors).filter(([field, message]) => (
      knownFields.has(field) && typeof message === 'string' && message.trim()
    )),
  );

  return {
    fieldErrors,
    formError: isApiError && error.message.trim()
      ? error.message
      : 'The request could not be completed. Please try again.',
    requestId: isApiError ? error.requestId : undefined,
  };
}

function isFormData(value) {
  return typeof FormData !== 'undefined' && value instanceof FormData;
}

function addQueryParams(path, query) {
  if (typeof path !== 'string' || path.trim() === '') {
    throw new TypeError('An API request path is required.');
  }

  if (!query || typeof query !== 'object' || Array.isArray(query)) {
    throw new TypeError('Page query parameters must be an object.');
  }

  const hashIndex = path.indexOf('#');
  const pathAndQuery = hashIndex === -1 ? path : path.slice(0, hashIndex);
  const hash = hashIndex === -1 ? '' : path.slice(hashIndex);
  const queryIndex = pathAndQuery.indexOf('?');
  const pathname = queryIndex === -1 ? pathAndQuery : pathAndQuery.slice(0, queryIndex);
  const params = new URLSearchParams(queryIndex === -1 ? '' : pathAndQuery.slice(queryIndex + 1));

  Object.entries(query).forEach(([key, value]) => {
    if (value === undefined || value === null) return;

    params.delete(key);
    const values = Array.isArray(value) ? value : [value];
    values.forEach((item) => {
      if (item !== undefined && item !== null) {
        params.append(key, String(item));
      }
    });
  });

  const serializedParams = params.toString();
  return `${pathname}${serializedParams ? `?${serializedParams}` : ''}${hash}`;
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

  const apiBaseUrl = baseUrl.trim();

  async function request(path, options = {}) {
    if (typeof path !== 'string' || path.trim() === '') {
      throw new TypeError('An API request path is required.');
    }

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
    } else if (isFormData(body)) {
      headers.delete('Content-Type');
    }

    if (getAccessToken) {
      let accessToken;
      try {
        accessToken = await getAccessToken();
      } catch (cause) {
        throw new ApiError({
          status: 0,
          code: 'AUTH_TOKEN_ERROR',
          message: 'Unable to obtain authentication credentials.',
          cause,
        });
      }

      if (accessToken) {
        headers.set('Authorization', `Bearer ${accessToken}`);
      }
    }

    let response;
    try {
      response = await fetchImpl(resolveUrl(apiBaseUrl, path.trim()), {
        ...fetchOptions,
        method,
        headers,
        body: requestBody,
      });
    } catch (cause) {
      if (cause && typeof cause === 'object' && cause.name === 'AbortError') {
        throw cause;
      }

      throw new ApiError({
        status: 0,
        code: 'NETWORK_ERROR',
        message: 'Unable to reach the API. Check your connection and try again.',
        cause,
      });
    }

    const contentType = (response.headers.get('content-type') || '').toLowerCase();
    let data;
    try {
      data = response.status === 204
        ? null
        : contentType.includes('json')
          ? await response.json()
          : await response.text();
    } catch (cause) {
      const requestId = response.headers.get('x-request-id') || undefined;
      throw new ApiError({
        status: response.status,
        code: response.ok ? 'INVALID_RESPONSE' : 'HTTP_ERROR',
        message: response.ok
          ? 'The API returned an invalid response.'
          : `Request failed with status ${response.status}.`,
        requestId,
        cause,
      });
    }

    if (!response.ok) {
      const errorBody = data && typeof data === 'object' ? data : {};
      const fieldErrors = errorBody.fieldErrors;
      const requestId = typeof errorBody.requestId === 'string' && errorBody.requestId.trim()
        ? errorBody.requestId
        : response.headers.get('x-request-id') || undefined;
      throw new ApiError({
        status: response.status,
        code: typeof errorBody.code === 'string' && errorBody.code.trim()
          ? errorBody.code
          : 'HTTP_ERROR',
        message: typeof errorBody.message === 'string' && errorBody.message.trim()
          ? errorBody.message
          : `Request failed with status ${response.status}.`,
        fieldErrors: fieldErrors && typeof fieldErrors === 'object' && !Array.isArray(fieldErrors)
          ? fieldErrors
          : {},
        requestId,
      });
    }

    return data;
  }

  function upload(path, formData, options = {}) {
    if (!isFormData(formData)) {
      throw new TypeError('An upload requires a FormData body.');
    }

    return request(path, {
      ...options,
      method: options.method || 'POST',
      body: formData,
    });
  }

  return {
    request,
    get: (path, options) => request(path, { ...options, method: 'GET' }),
    getPage: (path, query = {}, options) => request(addQueryParams(path, query), {
      ...options,
      method: 'GET',
    }),
    post: (path, body, options) => request(path, { ...options, method: 'POST', body }),
    put: (path, body, options) => request(path, { ...options, method: 'PUT', body }),
    patch: (path, body, options) => request(path, { ...options, method: 'PATCH', body }),
    delete: (path, options) => request(path, { ...options, method: 'DELETE' }),
    upload,
  };
}
