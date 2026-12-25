import { useEffect, useMemo, useState } from 'react';
import { MapPin, RotateCcw } from 'lucide-react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { BusinessCard } from '../components/BusinessCard.jsx';
import { CategoryFilter } from '../components/CategoryFilter.jsx';
import { MapView } from '../components/MapView.jsx';
import { SearchBar } from '../components/SearchBar.jsx';
import {
  Button,
  EmptyState,
  ErrorState,
  Input,
  LoadingState,
} from '../components/shared/index.js';
import { getBusinesses } from '../services/api.js';

const CITY_CENTERS = {
  'Addis Ababa': { lat: 9.0054, lng: 38.7636, zoom: 12 },
  Hawassa: { lat: 7.0504, lng: 38.4955, zoom: 13 },
  'Bahir Dar': { lat: 11.5742, lng: 37.3614, zoom: 13 },
  'Dire Dawa': { lat: 9.6009, lng: 41.8501, zoom: 13 },
  Mekelle: { lat: 13.4967, lng: 39.4753, zoom: 13 },
  Adama: { lat: 8.54, lng: 39.27, zoom: 13 },
};

const RADIUS_OPTIONS = [
  { value: 0, label: 'Any distance' },
  { value: 5, label: 'Within 5 km' },
  { value: 10, label: 'Within 10 km' },
  { value: 25, label: 'Within 25 km' },
  { value: 100, label: 'Within 100 km' },
  { value: 500, label: 'Nationwide (500 km)' },
];

function distanceKm(lat1, lng1, lat2, lng2) {
  const toRad = (deg) => (deg * Math.PI) / 180;
  const earthKm = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return 2 * earthKm * Math.asin(Math.sqrt(a));
}

/**
 * Interactive Map & Listings directory page with search, category, city, and radius
 * filters, synced card selection, and Leaflet map markers/popups.
 */
export function ListingsPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const [businesses, setBusinesses] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');

  const [query, setQuery] = useState(() => searchParams.get('q') || '');
  const [category, setCategory] = useState(() => searchParams.get('category') || '');
  const [city, setCity] = useState(() => searchParams.get('city') || '');
  const [radiusKm, setRadiusKm] = useState(() => Number(searchParams.get('radius') || 0));
  const [selectedId, setSelectedId] = useState(null);

  async function loadBusinesses() {
    setIsLoading(true);
    setError('');
    try {
      const data = await getBusinesses();
      setBusinesses(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(err?.message || 'Unable to load directory listings.');
    } finally {
      setIsLoading(false);
    }
  }

  useEffect(() => {
    loadBusinesses();
  }, []);

  const categories = useMemo(
    () => Array.from(new Set(businesses.map((b) => b.category).filter(Boolean))).sort(),
    [businesses]
  );

  const cities = useMemo(() => {
    const merged = new Set(Object.keys(CITY_CENTERS));
    businesses.forEach((b) => {
      if (b.city) merged.add(b.city);
    });
    return Array.from(merged);
  }, [businesses]);

  const activeCenter = CITY_CENTERS[city] || CITY_CENTERS['Addis Ababa'];

  const filteredBusinesses = useMemo(() => {
    const term = query.trim().toLowerCase();
    return businesses.filter((business) => {
      if (category && business.category !== category) {
        return false;
      }
      if (city && radiusKm === 0 && business.city && business.city !== city) {
        return false;
      }
      if (radiusKm > 0) {
        const km = distanceKm(
          activeCenter.lat,
          activeCenter.lng,
          Number(business.lat),
          Number(business.lng)
        );
        if (km > radiusKm) {
          return false;
        }
      }
      if (term) {
        const haystack = [
          business.name,
          business.category,
          business.sub_city,
          business.city,
          business.address,
          business.description,
        ]
          .filter(Boolean)
          .join(' ')
          .toLowerCase();
        if (!haystack.includes(term)) {
          return false;
        }
      }
      return true;
    });
  }, [businesses, query, category, city, radiusKm, activeCenter]);

  const hasFilters = Boolean(query || category || city || radiusKm > 0);

  function resetFilters() {
    setQuery('');
    setCategory('');
    setCity('');
    setRadiusKm(0);
    setSelectedId(null);
  }

  return (
    <div className="stack-md">
      <header className="page-header">
        <div>
          <h1>Map &amp; Listings</h1>
          <p className="tabular-nums">
            Showing {isLoading ? 0 : filteredBusinesses.length}{' '}
            {filteredBusinesses.length === 1 ? 'business' : 'businesses'}
            {city ? ` near ${city}` : ' across Ethiopia'}
            {radiusKm > 0 ? ` within ${radiusKm} km` : ''}.
          </p>
        </div>

        <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
          {hasFilters && (
            <Button
              variant="ghost"
              size="sm"
              leftIcon={<RotateCcw size={14} />}
              onClick={resetFilters}
            >
              Reset filters
            </Button>
          )}
          <Button size="sm" onClick={() => navigate('/submissions')}>
            Submit a Listing
          </Button>
        </div>
      </header>

      <section className="filter-bar" aria-label="Directory filters">
        <SearchBar value={query} onChange={setQuery} />
        <CategoryFilter
          categories={categories}
          value={category}
          onChange={setCategory}
        />
        <Input
          as="select"
          name="city"
          value={city}
          onChange={(event) => {
            setSelectedId(null);
            setCity(event.target.value);
          }}
          aria-label="Filter by city"
          leftIcon={<MapPin size={15} />}
        >
          <option value="">All Ethiopian cities</option>
          {cities.map((item) => (
            <option key={item} value={item}>
              {item}
            </option>
          ))}
        </Input>
        <Input
          as="select"
          name="radius"
          value={String(radiusKm)}
          onChange={(event) => setRadiusKm(Number(event.target.value))}
          aria-label="Filter by radius"
        >
          {RADIUS_OPTIONS.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </Input>
      </section>

      {isLoading && (
        <LoadingState label="Loading map and business listings..." count={4} />
      )}

      {!isLoading && error && (
        <ErrorState
          title="Could not load map and business listings"
          description={error}
          onRetry={loadBusinesses}
        />
      )}

      {!isLoading && !error && filteredBusinesses.length === 0 && (
        <EmptyState
          title="No matching businesses found"
          description="Try widening your radius filter, selecting another city, or clearing search keywords."
          actionLabel="Clear all filters"
          onAction={resetFilters}
        />
      )}

      {!isLoading && !error && filteredBusinesses.length > 0 && (
        <div className="split-map-layout">
          <div className="listings-column" aria-label="Business listings">
            {filteredBusinesses.map((business) => (
              <BusinessCard
                key={business.id}
                business={business}
                selected={String(selectedId) === String(business.id)}
                onSelect={(id) => setSelectedId(id)}
              />
            ))}
          </div>

          <div className="map-column">
            <MapView
              businesses={filteredBusinesses}
              selectedId={selectedId}
              center={[activeCenter.lat, activeCenter.lng]}
              zoom={city ? activeCenter.zoom : 11}
              onSelectBusiness={(id) => setSelectedId(id)}
              onNavigateDetails={(id) => navigate(`/business/${id}`)}
            />
          </div>
        </div>
      )}
    </div>
  );
}

export default ListingsPage;
