import { describe, expect, it, vi } from 'vitest';
import {
  ApiError,
  exportReport,
  getBusinesses,
  getReportSummary,
  normalizeBusiness,
  registerBusiness,
  resetMockStore,
  searchBusinesses,
  submitListing,
} from '../src/services/api.js';

describe('API client (services/api.js)', () => {
  it('fetches businesses from VITE_API_BASE_URL and normalizes backend fields', async () => {
    vi.stubEnv('VITE_API_BASE_URL', 'https://api.example.test/');
    vi.stubEnv('VITE_USE_MOCKS', 'false');

    const payload = [
      {
        id: 42,
        name: 'Selam Bakery',
        category_name: 'Food & Grocery',
        sub_city_name: 'Bole',
        address: 'Bole Rd',
        phone: '+251911000222',
        location: { type: 'Point', coordinates: [38.7869, 8.9974] },
        status: 'approved',
      },
    ];
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(JSON.stringify(payload), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      })
    );
    vi.stubGlobal('fetch', fetchMock);

    const result = await getBusinesses();

    expect(result[0]).toMatchObject({
      id: '42',
      name: 'Selam Bakery',
      category: 'Food & Grocery',
      sub_city: 'Bole',
      lat: 8.9974,
      lng: 38.7869,
      status: 'approved',
    });
    expect(fetchMock).toHaveBeenCalledWith(
      'https://api.example.test/api/businesses/',
      expect.objectContaining({
        method: 'GET',
        headers: expect.objectContaining({ Accept: 'application/json' }),
      })
    );
  });

  it('normalizes GeoJSON Point coordinates from spatial search endpoint', async () => {
    vi.stubEnv('VITE_API_BASE_URL', 'https://api.example.test');
    vi.stubEnv('VITE_USE_MOCKS', 'false');

    const fetchMock = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify([
          {
            id: 7,
            name: 'Piassa Pharmacy',
            category_name: 'Healthcare',
            sub_city_name: 'Arada',
            address: 'Churchill Ave',
            phone: '+251911000333',
            location: { type: 'Point', coordinates: [38.7501, 9.0331] },
            distance_km: 1.4,
          },
        ]),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      )
    );
    vi.stubGlobal('fetch', fetchMock);

    const results = await searchBusinesses({
      latitude: 9.03,
      longitude: 38.75,
      radiusKm: 10,
      category: 'Healthcare',
    });

    expect(results[0].lat).toBe(9.0331);
    expect(results[0].lng).toBe(38.7501);
    expect(results[0].distanceKm).toBe(1.4);
    expect(fetchMock).toHaveBeenCalledWith(
      'https://api.example.test/api/search/?latitude=9.03&longitude=38.75&radius_km=10&category=Healthcare&limit=100',
      expect.any(Object)
    );
  });

  it('posts JSON payload when registering a business', async () => {
    vi.stubEnv('VITE_API_BASE_URL', 'https://api.example.test');
    vi.stubEnv('VITE_USE_MOCKS', 'false');

    const created = { id: 101, name: 'Addis Roasters', status: 'pending' };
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

    expect(result.id).toBe('101');
    expect(result.name).toBe('Addis Roasters');
    expect(fetchMock).toHaveBeenCalledWith(
      'https://api.example.test/api/businesses/',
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
      new Response(JSON.stringify({ detail: 'Duplicate business email' }), {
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

  it('calls report-service summary and export endpoints', async () => {
    vi.stubEnv('VITE_API_BASE_URL', 'https://api.example.test');
    vi.stubEnv('VITE_USE_MOCKS', 'false');

    const summaryPayload = {
      group_by: ['category', 'sub_city'],
      filters: { category: 'Healthcare' },
      total: 2,
      rows: [{ category: 'Healthcare', sub_city: 'Arada', count: 2 }],
    };

    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(
        new Response(JSON.stringify(summaryPayload), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        })
      )
      .mockResolvedValueOnce(
        new Response('PDF_BYTES', {
          status: 200,
          headers: {
            'Content-Type': 'application/pdf',
            'Content-Disposition': 'attachment; filename="directory_report.pdf"',
          },
        })
      );
    vi.stubGlobal('fetch', fetchMock);

    const summary = await getReportSummary({ category: 'Healthcare' });
    expect(summary.total).toBe(2);
    expect(fetchMock).toHaveBeenNthCalledWith(
      1,
      'https://api.example.test/reports/directory?group_by=category%2Csub_city&category=Healthcare',
      expect.any(Object)
    );

    const exported = await exportReport({ fileType: 'pdf', category: 'Healthcare' });
    expect(exported.filename).toBe('directory_report.pdf');
    expect(exported.blob.type).toBe('application/pdf');
    expect(exported.blob.size).toBeGreaterThan(0);
    expect(fetchMock).toHaveBeenNthCalledWith(
      2,
      'https://api.example.test/reports/directory/export?group_by=category%2Csub_city&category=Healthcare&file_type=pdf',
      expect.any(Object)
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

    expect(normalizeBusiness({ id: 1, name: 'X' }).status).toBe('approved');
  });
});
