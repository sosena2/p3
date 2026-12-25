import mockBusinessesFixture from '../mocks/businesses.json';
import mockListingsFixture from '../mocks/listings.json';

const DEFAULT_API_BASE_URL = 'http://localhost:8080';
const DEFAULT_CENTER = { lat: 9.0192, lng: 38.7525 };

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
  const configured =
    import.meta.env.VITE_API_BASE_URL || import.meta.env.VITE_API_URL;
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

function getAuthHeaders() {
  if (typeof window === 'undefined' || !window.localStorage) {
    return {};
  }
  const token = window.localStorage.getItem('access_token');
  return token ? { Authorization: `Bearer ${token}` } : {};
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
    if (typeof payload.detail === 'string') {
      return payload.detail;
    }
    return payload.message || payload.error || fallback;
  }
  return fallback;
}

/**
 * Normalizes backend (Core API / GeoDjango) and mock business objects into one shape.
 */
export function normalizeBusiness(raw) {
  if (!raw || typeof raw !== 'object') {
    return raw;
  }

  const coords = Array.isArray(raw.location?.coordinates)
    ? raw.location.coordinates
    : null;

  const lat = Number(raw.lat ?? raw.latitude ?? coords?.[1] ?? DEFAULT_CENTER.lat);
  const lng = Number(raw.lng ?? raw.longitude ?? coords?.[0] ?? DEFAULT_CENTER.lng);

  return {
    ...raw,
    id: String(raw.id),
    name: raw.name || 'Unnamed Business',
    category:
      raw.category_name ||
      (typeof raw.category === 'string' ? raw.category : raw.category?.name) ||
      'General',
    sub_city:
      raw.sub_city_name ||
      (typeof raw.sub_city === 'string' ? raw.sub_city : raw.sub_city?.name) ||
      raw.area ||
      '',
    city: raw.city || 'Addis Ababa',
    region: raw.region || raw.region_name || 'Addis Ababa',
    address: raw.address || '',
    phone: raw.phone || '',
    email: raw.email || '',
    status: String(raw.status || 'approved').toLowerCase(),
    lat: Number.isFinite(lat) ? lat : DEFAULT_CENTER.lat,
    lng: Number.isFinite(lng) ? lng : DEFAULT_CENTER.lng,
    rating: Number(raw.rating ?? 4.7),
    reviewCount: Number(raw.reviewCount ?? raw.review_count ?? 24),
    description: raw.description || '',
    distanceKm:
      raw.distance_km !== undefined ? Number(raw.distance_km) : raw.distanceKm,
    created_at: raw.created_at || new Date().toISOString().slice(0, 10),
  };
}

/**
 * Fetch wrapper configured with base URL, JSON serialization, auth token, and error normalization.
 */
export async function apiRequest(path, options = {}) {
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  const url = `${getApiBaseUrl()}${normalizedPath}`;
  const { headers = {}, body, responseType = 'json', ...rest } = options;

  const requestHeaders = {
    Accept: responseType === 'blob' ? '*/*' : 'application/json',
    ...getAuthHeaders(),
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

  if (!response.ok) {
    const payload = await parseJsonSafely(response);
    const fallback = `Request failed with status ${response.status}`;
    throw new ApiError(extractErrorMessage(payload, fallback), {
      status: response.status,
      details: payload,
    });
  }

  if (responseType === 'blob') {
    const blob = await response.blob();
    const disposition = response.headers?.get?.('Content-Disposition') || '';
    const match = disposition.match(/filename="?([^"]+)"?/i);
    return { blob, filename: match?.[1] || null };
  }

  return parseJsonSafely(response);
}

function buildQuery(params) {
  const search = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && String(value).trim() !== '') {
      search.set(key, String(value));
    }
  });
  const qs = search.toString();
  return qs ? `?${qs}` : '';
}

export async function getBusinesses() {
  if (isMockMode()) {
    return structuredClone(mockBusinesses).map(normalizeBusiness);
  }

  try {
    const data = await apiRequest('/api/businesses/', { method: 'GET' });
    const list = Array.isArray(data) ? data : data?.results || [];
    return list.map(normalizeBusiness);
  } catch (err) {
    if (err?.status === 401 || err?.status === 403) {
      const publicList = await searchBusinesses({
        latitude: DEFAULT_CENTER.lat,
        longitude: DEFAULT_CENTER.lng,
        radiusKm: 100,
      });
      return publicList;
    }
    throw err;
  }
}

export async function getBusinessById(id) {
  if (isMockMode()) {
    const match = mockBusinesses.find((item) => String(item.id) === String(id));
    if (!match) {
      throw new ApiError('Business not found', { status: 404 });
    }
    return normalizeBusiness(structuredClone(match));
  }

  try {
    const data = await apiRequest(`/api/businesses/${id}/`, { method: 'GET' });
    return normalizeBusiness(data);
  } catch (err) {
    if (err?.status === 401 || err?.status === 403 || err?.status === 404) {
      const list = await searchBusinesses({
        latitude: DEFAULT_CENTER.lat,
        longitude: DEFAULT_CENTER.lng,
        radiusKm: 100,
      });
      const match = list.find((item) => String(item.id) === String(id));
      if (match) {
        return match;
      }
    }
    throw err;
  }
}

export async function searchBusinesses({
  latitude = DEFAULT_CENTER.lat,
  longitude = DEFAULT_CENTER.lng,
  radiusKm = 50,
  category = '',
  limit = 100,
} = {}) {
  if (isMockMode()) {
    return structuredClone(mockBusinesses)
      .map(normalizeBusiness)
      .filter((item) =>
        category ? item.category.toLowerCase() === category.toLowerCase() : true
      );
  }

  const query = buildQuery({
    latitude,
    longitude,
    radius_km: radiusKm,
    category,
    limit,
  });
  const data = await apiRequest(`/api/search/${query}`, { method: 'GET' });
  const list = Array.isArray(data) ? data : data?.results || [];
  return list.map(normalizeBusiness);
}

export async function registerBusiness(businessData) {
  if (isMockMode()) {
    const created = normalizeBusiness({
      id: `bus-${String(mockBusinesses.length + 1).padStart(3, '0')}`,
      lat: DEFAULT_CENTER.lat,
      lng: DEFAULT_CENTER.lng,
      status: 'pending',
      created_at: new Date().toISOString().slice(0, 10),
      ...businessData,
    });
    mockBusinesses = [created, ...mockBusinesses];
    return structuredClone(created);
  }

  const created = await apiRequest('/api/businesses/', {
    method: 'POST',
    body: businessData,
  });
  return normalizeBusiness(created);
}

export async function getListings() {
  if (isMockMode()) {
    return structuredClone(mockListings);
  }

  const data = await apiRequest('/api/businesses/', { method: 'GET' });
  const list = Array.isArray(data) ? data : data?.results || [];
  return list.map((raw) => {
    const normalized = normalizeBusiness(raw);
    return {
      id: normalized.id,
      businessId: normalized.id,
      businessName: normalized.name,
      title: raw.title || normalized.name,
      category: normalized.category,
      summary: raw.summary || normalized.description,
      hours: raw.hours || 'Mon-Sat 08:30 - 18:00',
      tags: Array.isArray(raw.tags) ? raw.tags : [],
      status: normalized.status,
      submittedDate: String(normalized.created_at).slice(0, 10),
    };
  });
}

export async function submitListing(listingData) {
  if (isMockMode()) {
    const matchedBusiness = mockBusinesses.find(
      (b) => String(b.id) === String(listingData.businessId)
    );
    const created = {
      id: `lst-${String(mockListings.length + 1).padStart(3, '0')}`,
      businessName: matchedBusiness?.name || 'Registered Business',
      category: matchedBusiness?.category || 'General',
      status: String(listingData.status || matchedBusiness?.status || 'pending').toLowerCase(),
      submittedDate: new Date().toISOString().slice(0, 10),
      ...listingData,
    };
    mockListings = [created, ...mockListings];
    return structuredClone(created);
  }

  const payload = {
    description: listingData.summary
      ? `${listingData.title} (${listingData.hours}) - ${listingData.summary}`
      : listingData.title,
  };

  const response = listingData.businessId
    ? await apiRequest(`/api/businesses/${listingData.businessId}/`, {
        method: 'PATCH',
        body: payload,
      })
    : await apiRequest('/api/businesses/', {
        method: 'POST',
        body: { name: listingData.title, ...payload },
      });

  const normalized = normalizeBusiness(response);
  return {
    id: normalized.id,
    businessId: normalized.id,
    businessName: normalized.name,
    title: listingData.title || normalized.name,
    category: normalized.category,
    summary: listingData.summary || normalized.description,
    hours: listingData.hours || '',
    tags: listingData.tags || [],
    status: normalized.status,
    submittedDate: String(normalized.created_at).slice(0, 10),
  };
}

function buildMockReport({
  groupBy = 'category,sub_city',
  category = '',
  subCity = '',
  region = '',
  status = '',
  startDate = '',
  endDate = '',
} = {}) {
  const filtered = mockBusinesses
    .map(normalizeBusiness)
    .filter((item) => {
      if (category && item.category !== category) return false;
      if (subCity && item.sub_city !== subCity) return false;
      if (region && item.region !== region) return false;
      if (status && item.status !== status.toLowerCase()) return false;
      if (startDate && item.created_at < startDate) return false;
      if (endDate && item.created_at > endDate) return false;
      return true;
    });

  const fields = groupBy
    .split(',')
    .map((f) => f.trim())
    .filter(Boolean);
  const grouped = new Map();

  for (const item of filtered) {
    const keyParts = fields.map((field) => item[field] || 'Unspecified');
    const key = keyParts.join('||');
    if (!grouped.has(key)) {
      const row = { count: 0 };
      fields.forEach((field, idx) => {
        row[field] = keyParts[idx];
      });
      grouped.set(key, row);
    }
    grouped.get(key).count += 1;
  }

  return {
    group_by: fields,
    filters: {
      ...(category ? { category } : {}),
      ...(subCity ? { sub_city: subCity } : {}),
      ...(region ? { region } : {}),
      ...(status ? { status } : {}),
    },
    total: filtered.length,
    rows: Array.from(grouped.values()).sort((a, b) => b.count - a.count),
    records: filtered,
  };
}

export async function getReportFilters() {
  if (isMockMode()) {
    const normalized = mockBusinesses.map(normalizeBusiness);
    const unique = (field) =>
      Array.from(new Set(normalized.map((b) => b[field]).filter(Boolean))).sort();
    return {
      category: unique('category'),
      sub_city: unique('sub_city'),
      region: unique('region'),
    };
  }

  return apiRequest('/reports/filters', { method: 'GET' });
}

export async function getReportSummary(params = {}) {
  const {
    groupBy = 'category,sub_city',
    category = '',
    subCity = '',
    region = '',
    status = '',
    startDate = '',
    endDate = '',
  } = params;

  if (isMockMode()) {
    return buildMockReport({
      groupBy,
      category,
      subCity,
      region,
      status,
      startDate,
      endDate,
    });
  }

  const query = buildQuery({
    group_by: groupBy,
    category,
    sub_city: subCity,
    region,
    status,
    start_date: startDate,
    end_date: endDate,
  });

  return apiRequest(`/reports/directory${query}`, { method: 'GET' });
}

export async function exportReport({
  fileType = 'xlsx',
  groupBy = 'category,sub_city',
  category = '',
  subCity = '',
  region = '',
  status = '',
  startDate = '',
  endDate = '',
} = {}) {
  if (isMockMode()) {
    const summary = buildMockReport({
      groupBy,
      category,
      subCity,
      region,
      status,
      startDate,
      endDate,
    });
    const content = JSON.stringify(summary, null, 2);
    const mime =
      fileType === 'pdf'
        ? 'application/pdf'
        : 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
    return {
      blob: new Blob([content], { type: mime }),
      filename: `directory_report.${fileType}`,
    };
  }

  const query = buildQuery({
    group_by: groupBy,
    category,
    sub_city: subCity,
    region,
    status,
    start_date: startDate,
    end_date: endDate,
    file_type: fileType,
  });

  const { blob, filename } = await apiRequest(
    `/reports/directory/export${query}`,
    {
      method: 'GET',
      responseType: 'blob',
    }
  );
  return {
    blob,
    filename: filename || `directory_report.${fileType}`,
  };
}
