import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { getBusinesses } from '../services/api.js';
import { Alert, Card } from '../components/shared/index.js';

/**
 * Home landing page displaying directory overview and registered businesses.
 */
export function HomePage() {
  const [businesses, setBusinesses] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;

    async function loadBusinesses() {
      setIsLoading(true);
      setError('');
      try {
        const data = await getBusinesses();
        if (!cancelled) {
          setBusinesses(Array.isArray(data) ? data : []);
        }
      } catch (err) {
        if (!cancelled) {
          setError(err?.message || 'Failed to load directory businesses.');
        }
      } finally {
        if (!cancelled) {
          setIsLoading(false);
        }
      }
    }

    loadBusinesses();
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <div className="form-stack">
      <Card
        title="Discover Businesses Across Ethiopia"
        subtitle="Browse verified businesses, register your enterprise, or publish a directory listing."
      >
        <div className="hero-actions">
          <Link to="/register" className="btn btn-primary">
            Register a Business
          </Link>
          <Link to="/listings" className="btn btn-secondary">
            Submit a Listing
          </Link>
        </div>
      </Card>

      <header className="page-header">
        <h1>Registered Businesses</h1>
        <p>Sample and registered Ethiopian businesses ready for map &amp; listing discovery.</p>
      </header>

      {isLoading && <Alert variant="info">Loading businesses...</Alert>}
      {error && <Alert variant="error">{error}</Alert>}

      {!isLoading && !error && (
        <div className="grid-cards">
          {businesses.map((business) => (
            <Card
              key={business.id}
              title={business.name}
              subtitle={business.category}
              headerAction={
                <span className={`status-badge status-badge--${business.status}`}>
                  {business.status}
                </span>
              }
            >
              <ul className="meta-list">
                <li>
                  <strong>Address:</strong> {business.address}
                </li>
                <li>
                  <strong>Phone:</strong> {business.phone}
                </li>
                <li>
                  <strong>Email:</strong> {business.email}
                </li>
                <li>
                  <strong>Coords:</strong> {business.lat}, {business.lng}
                </li>
              </ul>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

export default HomePage;
