import { useEffect, useMemo, useState } from 'react';
import { RotateCcw } from 'lucide-react';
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

/**
 * Interactive Map & Listings directory page with search, category/area filters,
 * synced card selection, and Leaflet map markers/popups.
 */
export function ListingsPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const [businesses, setBusinesses] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');

  const [query, setQuery] = useState(() => searchParams.get('q') || '');
  const [category, setCategory] = useState(() => searchParams.get('category') || '');
  const [area, setArea] = useState('');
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

  const areas = useMemo(
    () =>
      Array.from(
        new Set(businesses.map((b) => b.sub_city || b.city).filter(Boolean))
      ).sort(),
    [businesses]
  );

  const filteredBusinesses = useMemo(() => {
    const term = query.trim().toLowerCase();
    return businesses.filter((business) => {
      if (category && business.category !== category) {
        return false;
      }
      const businessArea = business.sub_city || business.city || '';
      if (area && businessArea !== area) {
        return false;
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
  }, [businesses, query, category, area]);

  const hasFilters = Boolean(query || category || area);

  function resetFilters() {
    setQuery('');
    setCategory('');
    setArea('');
    setSelectedId(null);
  }

  return (
    <div className="stack-md">
      <header className="page-header">
        <div>
          <h1>Map &amp; Listings</h1>
          <p className="tabular-nums">
            Showing {isLoading ? 0 : filteredBusinesses.length}{' '}
            {filteredBusinesses.length === 1 ? 'business' : 'businesses'} across
            Ethiopia.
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
          name="area"
          value={area}
          onChange={(event) => setArea(event.target.value)}
          aria-label="Filter by area"
        >
          <option value="">All areas &amp; cities</option>
          {areas.map((item) => (
            <option key={item} value={item}>
              {item}
            </option>
          ))}
        </Input>
      </section>

      {isLoading && <LoadingState label="Loading map and business listings..." count={4} />}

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
          description="Try clearing your search keywords or switching category and area filters."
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
              zoom={11}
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
