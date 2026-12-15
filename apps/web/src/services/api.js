import mockBusinessesFixture from '../mocks/businesses.json';
import mockListingsFixture from '../mocks/listings.json';

const DEFAULT_API_BASE_URL = 'http://localhost:8000/api/v1';

let mockBusinesses = structuredClone(mockBusinessesFixture);
let mockListings = structuredClone(mockListingsFixture);

/**
 * Error raised for failed API requests or invalid responses.
 */
export class ApiError extends Error {
  constructor(message, { status = 0, details = null } = {}) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.details = details;
  }
}

export function getApiBaseUrl() {
  const configured = import.meta.env.VITE_API_BASE_URL;
  return (configured || DEFAULT_API_BASE_URL).replace(/\/+$/, '');
}

export function isMockMode() {
  if (import.meta.env.VITE_USE_MOCKS === 'true') {
    return true;
  }
  if (import.meta.env.VITE_USE_MOCKS === 'false') {
    return false;
  }
  return import.meta.env.MODE !== 'test' && !import.meta.env.VITE_API_BASE_URL;
}

export function resetMockStore() {
  mockBusinesses = structuredClone(mockBusinessesFixture);
  mockListings = structuredClone(mockListingsFixture);
}

async function parseJsonSafely(response) {
  const text = await response.text();
  if (!text) {
    return null;
  }
  try {
    return JSON.parse(text);
  } catch {
    return { message: text };
  }
}

function extractErrorMessage(payload, fallback) {
  if (payload && typeof payload === 'object') {
    return payload.message || payload.error || payload.detail || fallback;
  }
  return fallback;
}

/**
 * Fetch wrapper configured with base URL, JSON serialization, and error normalization.
 */
export async function apiRequest(path, options = {}) {
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  const url = `${getApiBaseUrl()}${normalizedPath}`;
  const { headers = {}, body, ...rest } = options;

  const requestHeaders = {
    Accept: 'application/json',
    ...headers,
  };

  let serializedBody = body;
  if (body !== undefined && typeof body !== 'string') {
    requestHeaders['Content-Type'] = 'application/json';
    serializedBody = JSON.stringify(body);
  }

  let response;
  try {
    response = await fetch(url, {
      ...rest,
      headers: requestHeaders,
      body: serializedBody,
    });
  } catch (err) {
    throw new ApiError(
      err?.message ? `Network error: ${err.message}` : 'Network request failed',
      { status: 0, details: err }
    );
  }

  const payload = await parseJsonSafely(response);

  if (!response.ok) {
    const fallback = `Request failed with status ${response.status}`;
    throw new ApiError(extractErrorMessage(payload, fallback), {
      status: response.status,
      details: payload,
    });
  }

  return payload;
}

export async function getBusinesses() {
  if (isMockMode()) {
    return structuredClone(mockBusinesses);
  }
  return apiRequest('/businesses', { method: 'GET' });
}

export async function registerBusiness(businessData) {
  if (isMockMode()) {
    const created = {
      id: `bus-${String(mockBusinesses.length + 1).padStart(3, '0')}`,
      lat: 9.0192,
      lng: 38.7525,
      status: 'pending',
      ...businessData,
    };
    mockBusinesses = [created, ...mockBusinesses];
    return structuredClone(created);
  }
  return apiRequest('/businesses', {
    method: 'POST',
    body: businessData,
  });
}

export async function getListings() {
  if (isMockMode()) {
    return structuredClone(mockListings);
  }
  return apiRequest('/listings', { method: 'GET' });
}

export async function submitListing(listingData) {
  if (isMockMode()) {
    const matchedBusiness = mockBusinesses.find((b) => b.id === listingData.businessId);
    const created = {
      id: `lst-${String(mockListings.length + 1).padStart(3, '0')}`,
      businessName: matchedBusiness?.name || 'Registered Business',
      category: matchedBusiness?.category || 'General',
      status: 'pending',
      ...listingData,
    };
    mockListings = [created, ...mockListings];
    return structuredClone(created);
  }
  return apiRequest('/listings', {
    method: 'POST',
    body: listingData,
  });
}
