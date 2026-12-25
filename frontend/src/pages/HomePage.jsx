import { useEffect, useMemo, useState } from 'react';
import { ArrowRight, Layers, MapPin, Star } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { SearchBar } from '../components/SearchBar.jsx';
import {
  Button,
  Card,
  EmptyState,
  ErrorState,
  Input,
  LoadingState,
  StatusBadge,
} from '../components/shared/index.js';
import { getBusinesses } from '../services/api.js';

const ETHIOPIAN_CITIES = [
  'Addis Ababa',
  'Hawassa',
  'Bahir Dar',
  'Dire Dawa',
  'Mekelle',
  'Adama',
];

const RADIUS_OPTIONS = [
  { value: '0', label: 'Any distance' },
  { value: '5', label: 'Within 5 km' },
  { value: '10', label: 'Within 10 km' },
  { value: '25', label: 'Within 25 km' },
  { value: '100', label: 'Within 100 km' },
];

export function getBusinessImage(business) {
  if (business?.imageUrl) {
    return business.imageUrl;
  }
  const cat = String(business?.category || '').toLowerCase();
  if (cat.includes('coffee') || cat.includes('cafe') || cat.includes('food')) {
    return '/images/biz-coffee.jpg';
  }
  if (cat.includes('tech')) {
    return '/images/biz-tech.jpg';
  }
  if (cat.includes('hospitality') || cat.includes('hotel')) {
    return '/images/biz-hotel.jpg';
  }
  if (cat.includes('retail') || cat.includes('textile') || cat.includes('craft')) {
    return '/images/biz-textile.jpg';
  }
  return '/images/hero-addis.jpg';
}

/**
 * Landing page matching the Ethiopian Business Directory Figma layout:
 * split hero with search card + Addis Ababa skyline card, 4 stat cards,
 * category cards, featured verified cards, and CTA banner.
 */
export function HomePage() {
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('');
  const [city, setCity] = useState('Addis Ababa');
  const [radius, setRadius] = useState('0');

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

  const approvedCount = useMemo(
    () => businesses.filter((b) => b.status === 'approved').length,
    [businesses]
  );

  const featuredBusinesses = useMemo(() => {
    const approved = businesses.filter((b) => b.status === 'approved');
    return (approved.length > 0 ? approved : businesses).slice(0, 4);
  }, [businesses]);

  const cityCount = useMemo(() => {
    const unique = new Set(
      businesses.map((b) => b.city || b.sub_city).filter(Boolean)
    );
    return Math.max(unique.size, ETHIOPIAN_CITIES.length);
  }, [businesses]);

  function handleSearchSubmit(event) {
    event.preventDefault();
    const params = new URLSearchParams();
    if (query.trim()) params.set('q', query.trim());
    if (category) params.set('category', category);
    if (city) params.set('city', city);
    if (radius && radius !== '0') params.set('radius', radius);
    const qs = params.toString();
    navigate(`/listings${qs ? `?${qs}` : ''}`);
  }

  return (
    <div className="stack-lg">
      <section>
        <div className="hero-split">
          <div className="hero-left">
            <p className="hero-eyebrow-text">Trusted Directory Across Ethiopia</p>
            <h1 className="hero-title">
              Find verified Ethiopian businesses by category and distance.
            </h1>
            <p className="hero-subtitle">
              Search roasteries, software firms, hotels, clinics, and logistics
              partners across Addis Ababa and major regional hubs.
            </p>

            <form className="hero-search-card" onSubmit={handleSearchSubmit}>
              <div className="field">
                <label className="field-label" htmlFor="hero-search">
                  What are you looking for?
                </label>
                <SearchBar
                  value={query}
                  onChange={setQuery}
                  placeholder="Search by business name, service, or neighborhood..."
                />
              </div>

              <div className="hero-filter-row">
                <Input
                  as="select"
                  label="Category"
                  name="heroCategory"
                  value={category}
                  onChange={(event) => setCategory(event.target.value)}
                >
                  <option value="">All categories</option>
                  {categoryCounts.map((item) => (
                    <option key={item.name} value={item.name}>
                      {item.name}
                    </option>
                  ))}
                </Input>

                <Input
                  as="select"
                  label="City / Area"
                  name="heroCity"
                  value={city}
                  onChange={(event) => setCity(event.target.value)}
                  leftIcon={<MapPin size={15} />}
                >
                  <option value="">All cities</option>
                  {ETHIOPIAN_CITIES.map((item) => (
                    <option key={item} value={item}>
                      {item}
                    </option>
                  ))}
                </Input>

                <Input
                  as="select"
                  label="Radius"
                  name="heroRadius"
                  value={radius}
                  onChange={(event) => setRadius(event.target.value)}
                >
                  {RADIUS_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </Input>
              </div>

              <div className="hero-search-footer">
                <span className="hero-tip">
                  Tip: Choose a city and radius to preview coverage on the
                  interactive map.
                </span>
                <Button type="submit" size="lg">
                  <span>Search Directory</span>
                  <ArrowRight size={16} aria-hidden="true" />
                </Button>
              </div>
            </form>
          </div>

          <div className="hero-photo-card">
            <img
              src="/images/hero-addis.jpg"
              alt="Modern sunlit commercial boulevard in Addis Ababa, Ethiopia"
            />
            <div className="hero-photo-overlay" aria-hidden="true" />
            <div className="hero-photo-caption">
              <h2>Addis Ababa &amp; Regional Hubs</h2>
              <p>Bole · Kazanchis · Piassa · Hawassa · Bahir Dar · Dire Dawa</p>
            </div>
          </div>
        </div>

        <section className="stats-grid-4" aria-label="Directory highlights">
          <div className="stat-card">
            <span className="stat-label">Total Listings</span>
            <span className="stat-value">{businesses.length}</span>
            <span className="stat-hint">Active directory records</span>
          </div>
          <div className="stat-card">
            <span className="stat-label">Verified &amp; Approved</span>
            <span className="stat-value">{approvedCount}</span>
            <span className="stat-hint">Checked contact &amp; location info</span>
          </div>
          <div className="stat-card">
            <span className="stat-label">Ethiopian Cities</span>
            <span className="stat-value">{cityCount}</span>
            <span className="stat-hint">Federal &amp; regional hubs</span>
          </div>
          <div className="stat-card">
            <span className="stat-label">Business Categories</span>
            <span className="stat-value">{categoryCounts.length}</span>
            <span className="stat-hint">Core industry sectors</span>
          </div>
        </section>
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
                <h2 style={{ margin: 0 }}>Browse by category</h2>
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
                      <div style={{ fontWeight: 700, color: '#030712' }}>
                        {cat.name}
                      </div>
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
                <h2 style={{ margin: 0 }}>Featured verified businesses</h2>
                <p>
                  Highly rated establishments across Addis Ababa ready for direct
                  contact.
                </p>
              </div>
            </div>

            <div className="grid-featured-4">
              {featuredBusinesses.map((business) => (
                <Card
                  key={business.id}
                  interactive
                  className="card--pad-none"
                  onClick={() => navigate(`/business/${business.id}`)}
                >
                  <div className="card-media">
                    <img src={getBusinessImage(business)} alt={business.name} />
                  </div>
                  <div className="card-content-pad">
                    <div
                      style={{
                        fontSize: '0.75rem',
                        color: '#6b7280',
                        marginBottom: '0.25rem',
                      }}
                    >
                      {business.category} &middot; {business.sub_city || business.city}
                    </div>
                    <h3
                      style={{
                        margin: '0 0 0.4rem',
                        fontSize: '1rem',
                        fontWeight: 700,
                        color: '#030712',
                      }}
                    >
                      {business.name}
                    </h3>
                    <p
                      style={{
                        margin: '0 0 1rem',
                        fontSize: '0.75rem',
                        color: '#4b5563',
                        flex: 1,
                      }}
                    >
                      {business.description || 'Verified Ethiopian business entry.'}
                    </p>
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        paddingTop: '0.75rem',
                        borderTop: '1px solid #f3f4f6',
                      }}
                    >
                      <StatusBadge status={business.status} />
                      <span
                        className="tabular-nums"
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '0.25rem',
                          fontSize: '0.75rem',
                          fontWeight: 600,
                          color: '#1f2937',
                        }}
                      >
                        <Star
                          size={13}
                          fill="#fcdd09"
                          color="#d4a000"
                          aria-hidden="true"
                        />
                        {Number(business.rating || 4.8).toFixed(1)}
                      </span>
                    </div>
                  </div>
                </Card>
              ))}
            </div>
          </section>
        </>
      )}

      <div className="cta-banner">
        <div style={{ maxWidth: '36rem' }}>
          <h2 style={{ margin: 0, fontSize: '1.5rem', fontWeight: 700, color: '#030712' }}>
            Grow your visibility or analyze market coverage across Ethiopia.
          </h2>
          <p style={{ margin: '0.5rem 0 0', fontSize: '0.9375rem', color: '#4b5563' }}>
            Register a new business in minutes, track approval status, or export
            category and regional reports in PDF and Excel formats.
          </p>
        </div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.75rem' }}>
          <Link to="/register">
            <Button size="lg">Register a Business</Button>
          </Link>
          <Link to="/reports">
            <Button variant="secondary" size="lg">
              Open Report Dashboard
            </Button>
          </Link>
        </div>
      </div>
    </div>
  );
}

export default HomePage;
