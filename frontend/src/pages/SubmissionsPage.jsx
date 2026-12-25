import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ListingSubmissionForm } from '../components/map-listing/index.js';
import {
  Card,
  EmptyState,
  ErrorState,
  LoadingState,
  StatusBadge,
} from '../components/shared/index.js';
import { getBusinesses, getListings } from '../services/api.js';

/**
 * Submissions page for linking a registered business to a directory listing and tracking review statuses.
 */
export function SubmissionsPage() {
  const [searchParams] = useSearchParams();
  const initialBusinessId = searchParams.get('businessId') || '';

  const [businesses, setBusinesses] = useState([]);
  const [listings, setListings] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');

  async function loadSubmissionsData() {
    setIsLoading(true);
    setError('');
    try {
      const [businessData, listingData] = await Promise.all([
        getBusinesses(),
        getListings().catch(() => []),
      ]);
      setBusinesses(Array.isArray(businessData) ? businessData : []);
      setListings(Array.isArray(listingData) ? listingData : []);
    } catch (err) {
      setError(err?.message || 'Unable to load directory submissions.');
    } finally {
      setIsLoading(false);
    }
  }

  useEffect(() => {
    loadSubmissionsData();
  }, []);

  function handleListingCreated(created) {
    setListings((prev) => [created, ...prev]);
  }

  return (
    <div className="stack-lg">
      <header className="page-header">
        <div>
          <h1>Listing Submissions</h1>
          <p>Submit listing details for a registered business and monitor approval status.</p>
        </div>
        <div className="step-pills" aria-label="Onboarding steps">
          <Link to="/register" className="step-pill step-pill--done">
            1. Business Info
          </Link>
          <span aria-hidden="true">&rarr;</span>
          <span className="step-pill step-pill--active">2. Submit Listing</span>
        </div>
      </header>

      {error && (
        <ErrorState
          title="Could not load submission data"
          description={error}
          onRetry={loadSubmissionsData}
        />
      )}

      <ListingSubmissionForm
        businesses={businesses}
        isLoadingBusinesses={isLoading}
        initialBusinessId={initialBusinessId}
        onSuccess={handleListingCreated}
      />

      <section className="stack-md">
        <h2 style={{ margin: 0 }}>Submitted Listings</h2>
        {isLoading && <LoadingState label="Loading submissions..." count={2} />}
        {!isLoading && listings.length === 0 && (
          <EmptyState
            title="No listings submitted yet"
            description="Choose a registered business above to create your first directory listing."
          />
        )}
        {!isLoading && listings.length > 0 && (
          <div className="grid-cards">
            {listings.map((listing) => (
              <Card
                key={listing.id}
                title={listing.title}
                subtitle={listing.businessName}
                headerAction={<StatusBadge status={listing.status} />}
              >
                <p style={{ marginTop: 0 }}>{listing.summary}</p>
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

export default SubmissionsPage;
