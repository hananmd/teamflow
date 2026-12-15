/**
 * Resolves and normalizes the backend API base URL from Vite environment config.
 * - In development/test, falls back to http://localhost:5000 when unset.
 * - In production, returns '' when unset so missing config fails explicitly instead of calling localhost.
 */
export function resolveApiBaseUrl(
  rawUrl = import.meta.env.VITE_API_BASE_URL,
  isProd = Boolean(import.meta.env.PROD)
) {
  const trimmed = (rawUrl || '').trim();
  if (!trimmed) {
    return isProd ? '' : 'http://localhost:5000';
  }

  const withScheme = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
  return withScheme.replace(/\/+$/, '').replace(/\/api$/i, '');
}

const API_BASE_URL = resolveApiBaseUrl();

let tokenProvider = null;

export function setTokenProvider(provider) {
  tokenProvider = provider;
}

export class ApiError extends Error {
  constructor(status, code, message, details = null) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

async function parseErrorResponse(response) {
  let payload = null;
  try {
    payload = await response.json();
  } catch {
    return new ApiError(
      response.status,
      'HTTP_ERROR',
      response.statusText || `Request failed with status ${response.status}`
    );
  }

  const error = payload?.error;
  return new ApiError(
    response.status,
    error?.code || 'HTTP_ERROR',
    error?.message || `Request failed with status ${response.status}`,
    error?.details || null
  );
}

export async function apiRequest(path, options = {}) {
  if (!API_BASE_URL) {
    throw new ApiError(
      0,
      'API_CONFIG_ERROR',
      'VITE_API_BASE_URL is not configured for this production build.'
    );
  }

  const { method = 'GET', body, headers = {}, signal, skipAuth = false } = options;

  const requestHeaders = { ...headers };

  if (body !== undefined && !requestHeaders['Content-Type']) {
    requestHeaders['Content-Type'] = 'application/json';
  }

  if (!skipAuth && tokenProvider) {
    const token = await tokenProvider();
    if (token) {
      requestHeaders.Authorization = `Bearer ${token}`;
    }
  }

  const response = await fetch(`${API_BASE_URL}${path}`, {
    method,
    headers: requestHeaders,
    body: body !== undefined ? JSON.stringify(body) : undefined,
    signal,
  });

  if (!response.ok) {
    throw await parseErrorResponse(response);
  }

  if (response.status === 204) {
    return null;
  }

  const contentType = response.headers.get('content-type') || '';
  if (contentType.includes('application/json')) {
    return response.json();
  }

  return null;
}
