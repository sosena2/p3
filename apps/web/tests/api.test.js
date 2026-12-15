import { describe, expect, it, vi } from 'vitest';
import {
  ApiError,
  getBusinesses,
  registerBusiness,
  resetMockStore,
  submitListing,
} from '../src/services/api.js';

describe('API client (services/api.js)', () => {
  it('fetches businesses from VITE_API_BASE_URL and parses JSON', async () => {
    vi.stubEnv('VITE_API_BASE_URL', 'https://api.example.test/v1/');
    vi.stubEnv('VITE_USE_MOCKS', 'false');

    const payload = [{ id: 'bus-100', name: 'Selam Bakery' }];
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(JSON.stringify(payload), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      })
    );
    vi.stubGlobal('fetch', fetchMock);

    const result = await getBusinesses();

    expect(result).toEqual(payload);
    expect(fetchMock).toHaveBeenCalledWith(
      'https://api.example.test/v1/businesses',
      expect.objectContaining({
        method: 'GET',
        headers: expect.objectContaining({ Accept: 'application/json' }),
      })
    );
  });

  it('posts JSON payload when registering a business', async () => {
    vi.stubEnv('VITE_API_BASE_URL', 'https://api.example.test/v1');
    vi.stubEnv('VITE_USE_MOCKS', 'false');

    const created = { id: 'bus-101', name: 'Addis Roasters', status: 'pending' };
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(JSON.stringify(created), {
        status: 201,
        headers: { 'Content-Type': 'application/json' },
      })
    );
    vi.stubGlobal('fetch', fetchMock);

    const input = {
      name: 'Addis Roasters',
      category: 'Cafe & Coffee',
      address: 'Bole, Addis Ababa',
      phone: '+251911223344',
      email: 'info@addisroasters.et',
      description: 'Specialty coffee roaster.',
    };

    const result = await registerBusiness(input);

    expect(result).toEqual(created);
    expect(fetchMock).toHaveBeenCalledWith(
      'https://api.example.test/v1/businesses',
      expect.objectContaining({
        method: 'POST',
        headers: expect.objectContaining({
          'Content-Type': 'application/json',
          Accept: 'application/json',
        }),
        body: JSON.stringify(input),
      })
    );
  });

  it('throws ApiError with server message on HTTP error response', async () => {
    vi.stubEnv('VITE_USE_MOCKS', 'false');

    const fetchMock = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ message: 'Duplicate business email' }), {
        status: 409,
        headers: { 'Content-Type': 'application/json' },
      })
    );
    vi.stubGlobal('fetch', fetchMock);

    await expect(registerBusiness({ name: 'Test' })).rejects.toMatchObject({
      name: 'ApiError',
      status: 409,
      message: 'Duplicate business email',
    });
  });

  it('throws ApiError when fetch rejects due to network failure', async () => {
    vi.stubEnv('VITE_USE_MOCKS', 'false');

    const fetchMock = vi.fn().mockRejectedValue(new TypeError('Failed to fetch'));
    vi.stubGlobal('fetch', fetchMock);

    await expect(submitListing({ businessId: 'bus-001' })).rejects.toBeInstanceOf(
      ApiError
    );
  });

  it('uses mock fixtures when VITE_USE_MOCKS is true', async () => {
    vi.stubEnv('VITE_USE_MOCKS', 'true');
    resetMockStore();

    const businesses = await getBusinesses();
    expect(businesses.length).toBeGreaterThan(0);
    expect(businesses[0]).toHaveProperty('lat');
    expect(businesses[0]).toHaveProperty('lng');

    const created = await registerBusiness({
      name: 'Entoto Crafts',
      category: 'Retail & Crafts',
      address: 'Entoto Rd, Addis Ababa',
      phone: '+251911000111',
      email: 'hello@entotocrafts.et',
      description: 'Handmade pottery and woven baskets.',
    });

    expect(created.status).toBe('pending');
    const updated = await getBusinesses();
    expect(updated[0].name).toBe('Entoto Crafts');
  });
});
