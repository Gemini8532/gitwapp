import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { api } from './api';
import { server } from '../mocks/server';
import { http, HttpResponse } from 'msw';

describe('API Interceptor', () => {
  const originalLocation = window.location;

  beforeEach(() => {
    vi.clearAllMocks();

    // We need to allow window.location.href assignment for testing redirect
    // By default window.location is read-only in jsdom
    delete (window as any).location;
    // We need to provide a valid URL as base for axios relative requests
    (window as any).location = {
        href: 'http://localhost:3000/',
        origin: 'http://localhost:3000',
        toString: () => 'http://localhost:3000/'
    };

    localStorage.setItem('auth_token', 'valid-token');
  });

  afterEach(() => {
    window.location = originalLocation;
    localStorage.clear();
  });

  it('should redirect to login on 401 response', async () => {
    // Setup MSW handler to return 401
    server.use(
      http.get('/api/test-401', () => {
        return new HttpResponse(null, { status: 401 });
      })
    );

    try {
      await api.get('/test-401');
    } catch (error) {
      // Axios throws on 401, which is expected
    }

    // Expect auth_token to be removed
    expect(localStorage.removeItem).toHaveBeenCalledWith('auth_token');

    // Expect redirect to login
    expect(window.location.href).toBe('/login');
  });

  it('should not redirect on other errors', async () => {
      server.use(
        http.get('/api/test-500', () => {
          return new HttpResponse(null, { status: 500 });
        })
      );

      try {
        await api.get('/test-500');
      } catch (error) {
        // expected
      }

      // Should not have called removeItem
      expect(localStorage.removeItem).not.toHaveBeenCalledWith('auth_token');
      // Should not have changed location
      expect(window.location.href).not.toBe('/login');
  });
});
