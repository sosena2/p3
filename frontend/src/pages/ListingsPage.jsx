import { useEffect, useState } from 'react';
import { ListingSubmissionForm } from '../components/map-listing/index.js';
import { Alert, Card } from '../components/shared/index.js';
import { getBusinesses, getListings } from '../services/api.js';

/**
 * Page for submitting a new listing and browsing submitted listings.
 */
export function ListingsPage() {
  const [businesses, setBusinesses] = useState([]);
  const [listings, setListings] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;

    async function loadDirectoryData() {
      setIsLoading(true);
      setError('');
      try {
        const [businessData, listingData] = await Promise.all([
          getBusinesses(),
          getListings(),
        ]);
        if (!cancelled) {
          setBusinesses(Array.isArray(businessData) ? businessData : []);
          setListings(Array.isArray(listingData) ? listingData : []);
        }
      } catch (err) {
        if (!cancelled) {
          setError(err?.message || 'Unable to load directory data.');
        }
      } finally {
        if (!cancelled) {
          setIsLoading(false);
        }
      }
    }

    loadDirectoryData();
    return () => {
      cancelled = true;
    };
  }, []);

  function handleListingCreated(created) {
    setListings((prev) => [created, ...prev]);
  }

  return (
    <div className="form-stack">
      <header className="page-header">
        <h1>Directory Listings</h1>
        <p>Publish service details for a registered business and review active listings.</p>
      </header>

      {error && <Alert variant="error">{error}</Alert>}

      <ListingSubmissionForm
        businesses={businesses}
        isLoadingBusinesses={isLoading}
        onSuccess={handleListingCreated}
      />

      <section className="form-stack">
        <h2>Recent Listings</h2>
        {isLoading && <Alert variant="info">Loading listings...</Alert>}
        {!isLoading && listings.length === 0 && (
          <Alert variant="info">No listings submitted yet.</Alert>
        )}
        {!isLoading && listings.length > 0 && (
          <div className="grid-cards">
            {listings.map((listing) => (
              <Card
                key={listing.id}
                title={listing.title}
                subtitle={listing.businessName}
                headerAction={
                  <span className={`status-badge status-badge--${listing.status}`}>
                    {listing.status}
                  </span>
                }
              >
                <p>{listing.summary}</p>
                <ul className="meta-list">
                  <li>
                    <strong>Hours:</strong> {listing.hours}
                  </li>
                  {listing.tags?.length > 0 && (
                    <li>
                      <strong>Tags:</strong> {listing.tags.join(', ')}
                    </li>
                  )}
                </ul>
              </Card>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

export default ListingsPage;
