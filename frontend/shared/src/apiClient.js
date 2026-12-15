/**
 * Skillora Shared HTTP Client (@skillora/shared)
 * Conventions: Docs/architecture/API Conventions and DTO - Team CodeX_Project Skillora.md
 */

export const DEFAULT_ANDROID_API_BASE_URL = 'http://10.0.2.2:8080/api/v1';
export const DEFAULT_IOS_SIMULATOR_API_BASE_URL = 'http://localhost:8080/api/v1';
export const DEFAULT_API_PORT = 8080;
export const RECOMMENDATIONS_UNAVAILABLE_CODE = 'RECOMMENDATIONS_UNAVAILABLE';

export function extractHostFromExpoUri(expoHostUri) {
  if (!expoHostUri || typeof expoHostUri !== 'string') {
    return null;
  }
  const withoutProtocol = expoHostUri.trim().replace(/^[a-zA-Z]+:\/\//, '');
  const hostPort = withoutProtocol.split('/')[0] || '';
  const host = hostPort.split(':')[0] || '';
  if (!host || host === 'localhost' || host === '127.0.0.1') {
    return null;
  }
  return host;
}

export function resolveApiBaseUrl({
  envBaseUrl,
  platform = 'android',
  isPhysicalDevice = false,
  expoHostUri = null,
  apiPort = DEFAULT_API_PORT,
} = {}) {
  if (envBaseUrl && String(envBaseUrl).trim()) {
    return String(envBaseUrl).trim().replace(/\/+$/, '');
  }

  if (isPhysicalDevice) {
    const lanHost = extractHostFromExpoUri(expoHostUri);
    if (lanHost) {
      return `http://${lanHost}:${apiPort}/api/v1`;
    }
  }

  if (platform === 'ios') {
    return DEFAULT_IOS_SIMULATOR_API_BASE_URL;
  }

  return DEFAULT_ANDROID_API_BASE_URL;
}

export function createIdempotencyKey(operation = 'op') {
  const cleanOp = String(operation).replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 24) || 'op';
  const randomPart =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID()
      : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
  return `${cleanOp}-${randomPart}`;
}

export class ApiError extends Error {
  constructor({
    status = 0,
    code = 'UNKNOWN_ERROR',
    message = 'Request failed',
    fieldErrors = {},
    requestId = null,
    raw = null,
  } = {}) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.fieldErrors = fieldErrors && typeof fieldErrors === 'object' ? fieldErrors : {};
    this.requestId = requestId;
    this.raw = raw;
  }
}

export function normalizeFieldErrors(fieldErrors) {
  if (!fieldErrors) {
    return {};
  }
  if (Array.isArray(fieldErrors)) {
    const mapped = {};
    for (const entry of fieldErrors) {
      if (entry && entry.field && entry.message && !mapped[entry.field]) {
        mapped[entry.field] = entry.message;
      }
    }
    return mapped;
  }
  if (typeof fieldErrors === 'object') {
    return { ...fieldErrors };
  }
  return {};
}

export function isRecommendationsUnavailable(error) {
  if (!error) {
    return false;
  }
  return (
    error.status === 503 ||
    error.code === RECOMMENDATIONS_UNAVAILABLE_CODE
  );
}

/**
 * REC-12 helper: wraps an optional recommendation request so 503 / feature outages
 * degrade gracefully without breaking Customer discovery screens.
 */
export async function withRecommendationFallback(requestFn, emptyItems = []) {
  try {
    const data = await requestFn();
    const items = Array.isArray(data?.items)
      ? data.items
      : Array.isArray(data)
        ? data
        : emptyItems;
    return {
      items,
      data,
      unavailable: false,
      error: null,
    };
  } catch (error) {
    if (isRecommendationsUnavailable(error)) {
      return {
        items: emptyItems,
        data: null,
        unavailable: true,
        error,
      };
    }
    throw error;
  }
}

function buildQueryString(query) {
  if (!query || typeof query !== 'object') {
    return '';
  }
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) {
    if (value !== undefined && value !== null && value !== '') {
      params.append(key, String(value));
    }
  }
  const serialized = params.toString();
  return serialized ? `?${serialized}` : '';
}

export function createApiClient({
  baseUrl = DEFAULT_ANDROID_API_BASE_URL,
  getToken = () => null,
  onUnauthorized = null,
  fetchImpl = globalThis.fetch,
} = {}) {
  const normalizedBase = String(baseUrl).replace(/\/+$/, '');

  async function request(
    path,
    {
      method = 'GET',
      query,
      body,
      headers = {},
      idempotent = false,
      idempotencyKey,
      idempotencyOperation,
      signal,
      skipAuth = false,
    } = {}
  ) {
    if (typeof fetchImpl !== 'function') {
      throw new ApiError({
        status: 0,
        code: 'FETCH_UNAVAILABLE',
        message: 'Fetch implementation is not available',
      });
    }

    const normalizedPath = path.startsWith('/') ? path : `/${path}`;
    const url = `${normalizedBase}${normalizedPath}${buildQueryString(query)}`;

    const requestHeaders = {
      Accept: 'application/json',
      ...headers,
    };

    if (!skipAuth) {
      const token = await getToken?.();
      if (token) {
        requestHeaders.Authorization = `Bearer ${token}`;
      }
    }

    if (idempotent || idempotencyKey) {
      requestHeaders['Idempotency-Key'] =
        idempotencyKey ||
        createIdempotencyKey(idempotencyOperation || `${method.toLowerCase()}${normalizedPath}`);
    }

    const isFormData =
      typeof FormData !== 'undefined' && body instanceof FormData;

    let serializedBody = body;
    if (body !== undefined && body !== null && !isFormData && typeof body !== 'string') {
      requestHeaders['Content-Type'] = requestHeaders['Content-Type'] || 'application/json';
      serializedBody = JSON.stringify(body);
    }

    let response;
    try {
      response = await fetchImpl(url, {
        method,
        headers: requestHeaders,
        body: method === 'GET' || method === 'HEAD' ? undefined : serializedBody,
        signal,
      });
    } catch (networkError) {
      throw new ApiError({
        status: 0,
        code: 'NETWORK_ERROR',
        message: networkError?.message || 'Unable to connect to Skillora server',
        raw: networkError,
      });
    }

    const contentType = response.headers?.get?.('content-type') || '';
    let payload = null;
    if (response.status !== 204) {
      if (contentType.includes('application/json')) {
        try {
          payload = await response.json();
        } catch {
          payload = null;
        }
      } else {
        const text = await response.text();
        if (text) {
          try {
            payload = JSON.parse(text);
          } catch {
            payload = { message: text };
          }
        }
      }
    }

    if (!response.ok) {
      if (response.status === 401 && typeof onUnauthorized === 'function') {
        onUnauthorized(payload);
      }

      throw new ApiError({
        status: response.status,
        code:
          payload?.code ||
          (response.status === 503
            ? RECOMMENDATIONS_UNAVAILABLE_CODE
            : `HTTP_${response.status}`),
        message:
          payload?.message ||
          response.statusText ||
          `Request failed with status ${response.status}`,
        fieldErrors: normalizeFieldErrors(payload?.fieldErrors),
        requestId: payload?.requestId || null,
        raw: payload,
      });
    }

    return payload;
  }

  return {
    baseUrl: normalizedBase,
    request,
    get: (path, options) => request(path, { ...options, method: 'GET' }),
    post: (path, body, options) => request(path, { ...options, method: 'POST', body }),
    put: (path, body, options) => request(path, { ...options, method: 'PUT', body }),
    patch: (path, body, options) => request(path, { ...options, method: 'PATCH', body }),
    delete: (path, options) => request(path, { ...options, method: 'DELETE' }),
    checkHealth: () => request('/health', { method: 'GET', skipAuth: true }),
  };
}
