import { useEffect, useMemo, useState } from 'react';
import { ArrowRight, Building2, Compass, Layers } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { BusinessCard } from '../components/BusinessCard.jsx';
import { SearchBar } from '../components/SearchBar.jsx';
import {
  Button,
  Card,
  EmptyState,
  ErrorState,
  LoadingState,
} from '../components/shared/index.js';
import { getBusinesses } from '../services/api.js';

/**
 * Landing page featuring search, directory metrics, category cards, and verified highlights.
 */
export function HomePage() {
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const [businesses, setBusinesses] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');

  async function loadBusinesses() {
    setIsLoading(true);
    setError('');
    try {
      const data = await getBusinesses();
      setBusinesses(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(err?.message || 'Failed to load directory businesses.');
    } finally {
      setIsLoading(false);
    }
  }

  useEffect(() => {
    loadBusinesses();
  }, []);

  const categoryCounts = useMemo(() => {
    const counts = new Map();
    for (const item of businesses) {
      const cat = item.category || 'General';
      counts.set(cat, (counts.get(cat) || 0) + 1);
    }
    return Array.from(counts.entries())
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count);
  }, [businesses]);

  const featuredBusinesses = useMemo(() => {
    const approved = businesses.filter((b) => b.status === 'approved');
    return (approved.length > 0 ? approved : businesses).slice(0, 6);
  }, [businesses]);

  const cityCount = useMemo(
    () => new Set(businesses.map((b) => b.city || b.sub_city).filter(Boolean)).size,
    [businesses]
  );

  function handleSearchSubmit(event) {
    event.preventDefault();
    const qs = query.trim() ? `?q=${encodeURIComponent(query.trim())}` : '';
    navigate(`/listings${qs}`);
  }

  return (
    <div className="stack-lg">
      <section className="hero-banner">
        <span className="hero-eyebrow">Ethiopia&apos;s Verified Local Directory</span>
        <h1 className="hero-title">
          Discover, map, and verify Ethiopian businesses in one place.
        </h1>
        <p className="hero-subtitle">
          Search across Addis Ababa sub-cities and regional hubs, inspect interactive map
          locations, register your business, or review analytics reports.
        </p>

        <form className="hero-search-row" onSubmit={handleSearchSubmit}>
          <div style={{ flex: '1 1 280px', maxWidth: '420px' }}>
            <SearchBar
              value={query}
              onChange={setQuery}
              placeholder="Search coffee, pharmacy, Bole, Piassa..."
            />
          </div>
          <Button type="submit" size="lg" leftIcon={<Compass size={16} />}>
            Explore Map &amp; Listings
          </Button>
          <Link to="/register">
            <Button variant="secondary" size="lg">
              Register Business
            </Button>
          </Link>
        </form>
      </section>

      <section className="stats-grid" aria-label="Directory highlights">
        <div className="stat-card">
          <span className="stat-label">Directory Businesses</span>
          <span className="stat-value">{businesses.length}</span>
          <span className="stat-hint">Registered &amp; indexed listings</span>
        </div>
        <div className="stat-card">
          <span className="stat-label">Industry Categories</span>
          <span className="stat-value">{categoryCounts.length}</span>
          <span className="stat-hint">Active business sectors</span>
        </div>
        <div className="stat-card">
          <span className="stat-label">Cities &amp; Areas</span>
          <span className="stat-value">{cityCount}</span>
          <span className="stat-hint">Addis Ababa &amp; regional hubs</span>
        </div>
      </section>

      {isLoading && <LoadingState label="Loading directory businesses..." count={3} />}

      {!isLoading && error && (
        <ErrorState
          title="Unable to load directory highlights"
          description={error}
          onRetry={loadBusinesses}
        />
      )}

      {!isLoading && !error && businesses.length === 0 && (
        <EmptyState
          title="No businesses in the directory yet"
          description="Register the first business to populate map markers and listings."
          actionLabel="Register Business"
          onAction={() => navigate('/register')}
        />
      )}

      {!isLoading && !error && businesses.length > 0 && (
        <>
          <section className="stack-md">
            <div className="page-header">
              <div>
                <h2 style={{ margin: 0 }}>Browse by Category</h2>
                <p>Jump straight to filtered listings and map markers.</p>
              </div>
              <Link
                to="/listings"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.35rem',
                  fontSize: '0.875rem',
                  fontWeight: 600,
                  color: '#078930',
                }}
              >
                <span>View all listings</span>
                <ArrowRight size={15} />
              </Link>
            </div>

            <div className="grid-categories">
              {categoryCounts.map((cat) => (
                <Card
                  key={cat.name}
                  interactive
                  onClick={() =>
                    navigate(`/listings?category=${encodeURIComponent(cat.name)}`)
                  }
                >
                  <div className="stack-sm">
                    <div className="category-icon-box" aria-hidden="true">
                      <Layers size={18} />
                    </div>
                    <div>
                      <div style={{ fontWeight: 700, color: '#030712' }}>{cat.name}</div>
                      <div className="field-hint tabular-nums">
                        {cat.count} {cat.count === 1 ? 'business' : 'businesses'}
                      </div>
                    </div>
                  </div>
                </Card>
              ))}
            </div>
          </section>

          <section className="stack-md">
            <div className="page-header">
              <div>
                <h2 style={{ margin: 0 }}>Featured Verified Businesses</h2>
                <p>Inspect location coordinates, contact info, and moderation status.</p>
              </div>
            </div>

            <div className="grid-cards">
              {featuredBusinesses.map((business) => (
                <BusinessCard
                  key={business.id}
                  business={business}
                  onSelect={(id) => navigate(`/business/${id}`)}
                />
              ))}
            </div>
          </section>
        </>
      )}

      <Card padding="lg">
        <div className="page-header">
          <div>
            <h2 style={{ margin: 0, display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <Building2 size={20} color="#078930" aria-hidden="true" />
              Grow your visibility or analyze directory coverage
            </h2>
            <p>
              Register a business in minutes, submit a public listing, or export PDF and
              Excel analytics from the Report Dashboard.
            </p>
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.65rem' }}>
            <Link to="/register">
              <Button>Register a Business</Button>
            </Link>
            <Link to="/reports">
              <Button variant="secondary">Open Report Dashboard</Button>
            </Link>
          </div>
        </div>
      </Card>
    </div>
  );
}

export default HomePage;
