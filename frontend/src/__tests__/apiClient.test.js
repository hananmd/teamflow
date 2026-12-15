import { resolveApiBaseUrl } from '../services/apiClient';

describe('resolveApiBaseUrl', () => {
  it('defaults to localhost in development when VITE_API_BASE_URL is unset', () => {
    expect(resolveApiBaseUrl('', false)).toBe('http://localhost:5000');
    expect(resolveApiBaseUrl(undefined, false)).toBe('http://localhost:5000');
  });

  it('returns empty string in production when VITE_API_BASE_URL is unset', () => {
    expect(resolveApiBaseUrl('', true)).toBe('');
    expect(resolveApiBaseUrl('   ', true)).toBe('');
  });

  it('normalizes trailing slashes, duplicate /api suffix, and missing https scheme', () => {
    expect(resolveApiBaseUrl('https://teamflow-api.onrender.com/', true)).toBe(
      'https://teamflow-api.onrender.com'
    );
    expect(resolveApiBaseUrl('https://teamflow-api.onrender.com/api/', true)).toBe(
      'https://teamflow-api.onrender.com'
    );
    expect(resolveApiBaseUrl('teamflow-api.onrender.com', true)).toBe(
      'https://teamflow-api.onrender.com'
    );
  });
});
