import { useEffect, useState } from 'react';
import {
  ArrowLeft,
  Check,
  Copy,
  Mail,
  MessageSquare,
  Phone,
  Star,
} from 'lucide-react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { MapView } from '../components/MapView.jsx';
import {
  Alert,
  Button,
  Card,
  EmptyState,
  ErrorState,
  Input,
  LoadingState,
  StatusBadge,
} from '../components/shared/index.js';
import { getBusinessById } from '../services/api.js';
import { getBusinessImage } from './HomePage.jsx';

/**
 * Business Details page displaying full profile, contact workflow, and a location map.
 */
export function BusinessDetail() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [business, setBusiness] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [copied, setCopied] = useState(false);

  const [contactOpen, setContactOpen] = useState(false);
  const [contactMessage, setContactMessage] = useState('');
  const [contactStatus, setContactStatus] = useState('');

  async function loadBusiness() {
    setIsLoading(true);
    setError('');
    try {
      const data = await getBusinessById(id);
      setBusiness(data);
    } catch (err) {
      setError(err?.message || 'Could not load business profile.');
    } finally {
      setIsLoading(false);
    }
  }

  useEffect(() => {
    loadBusiness();
  }, [id]);

  function handleCopyAddress() {
    if (!business) return;
    const text = [business.address, business.sub_city, business.city]
      .filter(Boolean)
      .join(', ');
    navigator.clipboard?.writeText(text).catch(() => {});
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  }

  function handleSendInquiry(event) {
    event.preventDefault();
    if (!contactMessage.trim()) {
      return;
    }
    setContactStatus(`Your inquiry was prepared for ${business.name}.`);
    setContactMessage('');
  }

  if (isLoading) {
    return <LoadingState label="Loading business details..." count={2} />;
  }

  if (error) {
    return (
      <div className="stack-md">
        <Link to="/listings" style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem', fontWeight: 600 }}>
          <ArrowLeft size={16} /> Back to Map &amp; Listings
        </Link>
        <ErrorState
          title="Could not load business profile"
          description={error}
          onRetry={loadBusiness}
        />
      </div>
    );
  }

  if (!business) {
    return (
      <EmptyState
        title="Business listing not found"
        description="This listing may have been removed or is not yet published."
        actionLabel="Browse all businesses"
        onAction={() => navigate('/listings')}
      />
    );
  }

  return (
    <div className="stack-lg">
      <div className="page-header">
        <Link
          to="/listings"
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '0.4rem',
            fontSize: '0.875rem',
            fontWeight: 600,
            color: '#374151',
          }}
        >
          <ArrowLeft size={16} />
          <span>Back to Map &amp; Listings</span>
        </Link>
        <span className="field-hint">
          Home / Map &amp; Listings / <strong>{business.name}</strong>
        </span>
      </div>

      <Card className="card--pad-none">
        <div className="details-hero-grid">
          <div className="details-hero-media">
            <img src={getBusinessImage(business)} alt={business.name} />
          </div>
          <div style={{ padding: '1.5rem' }} className="stack-md">
            <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '0.6rem' }}>
              <StatusBadge status={business.status} size="md" />
              <span className="field-hint" style={{ fontWeight: 600 }}>
                {business.category}
              </span>
              {typeof business.rating === 'number' && (
                <span
                  className="tabular-nums"
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '0.25rem',
                    fontSize: '0.8125rem',
                    fontWeight: 600,
                  }}
                >
                  <Star size={14} fill="#fcdd09" color="#d4a000" aria-hidden="true" />
                  {business.rating.toFixed(1)} ({business.reviewCount} reviews)
                </span>
              )}
            </div>

            <div>
              <h1 style={{ margin: 0, fontSize: '2rem', fontWeight: 800 }}>
                {business.name}
              </h1>
              <p style={{ margin: '0.5rem 0 0', color: '#4b5563' }}>
                {business.description || 'Verified local business entry.'}
              </p>
            </div>

            <div
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                gap: '0.65rem',
                paddingTop: '0.75rem',
                borderTop: '1px solid #f3f4f6',
              }}
            >
              <Button
                leftIcon={<MessageSquare size={15} />}
                onClick={() => {
                  setContactStatus('');
                  setContactOpen(true);
                }}
              >
                Contact Business
              </Button>
              {business.phone && (
                <a href={`tel:${business.phone.replace(/\s+/g, '')}`}>
                  <Button variant="secondary" leftIcon={<Phone size={15} />}>
                    Call
                  </Button>
                </a>
              )}
              {business.email && (
                <a href={`mailto:${business.email}`}>
                  <Button variant="secondary" leftIcon={<Mail size={15} />}>
                    Email
                  </Button>
                </a>
              )}
              <Button
                variant="ghost"
                leftIcon={copied ? <Check size={15} color="#078930" /> : <Copy size={15} />}
                onClick={handleCopyAddress}
              >
                {copied ? 'Copied' : 'Copy Address'}
              </Button>
            </div>
          </div>
        </div>
      </Card>

      <div className="details-grid">
        <Card padding="lg" title="Contact & Profile Information">
          <dl className="dl-grid">
            <div className="dl-row">
              <dt>Address</dt>
              <dd>{business.address || 'Not provided'}</dd>
            </div>
            <div className="dl-row">
              <dt>Area / Sub-city</dt>
              <dd>{business.sub_city || 'Addis Ababa'}</dd>
            </div>
            <div className="dl-row">
              <dt>City / Region</dt>
              <dd>
                {[business.city, business.region].filter(Boolean).join(', ')}
              </dd>
            </div>
            <div className="dl-row">
              <dt>Phone</dt>
              <dd className="font-mono">{business.phone || 'Not provided'}</dd>
            </div>
            <div className="dl-row">
              <dt>Email</dt>
              <dd>{business.email || 'Not provided'}</dd>
            </div>
            <div className="dl-row">
              <dt>Coordinates</dt>
              <dd className="font-mono">
                {business.lat}, {business.lng}
              </dd>
            </div>
          </dl>
        </Card>

        <Card padding="lg" title="Location Map" subtitle={business.address}>
          <MapView
            businesses={[business]}
            selectedId={business.id}
            center={[Number(business.lat), Number(business.lng)]}
            zoom={14}
            compact
          />
        </Card>
      </div>

      {contactOpen && (
        <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label={`Contact ${business.name}`}>
          <div className="modal-panel stack-md">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h2 style={{ margin: 0, fontSize: '1.25rem' }}>Contact {business.name}</h2>
              <Button variant="ghost" size="sm" onClick={() => setContactOpen(false)}>
                Close
              </Button>
            </div>

            {contactStatus && <Alert variant="success">{contactStatus}</Alert>}

            <form className="form-stack" onSubmit={handleSendInquiry}>
              <Input
                as="textarea"
                label="Message"
                name="contactMessage"
                rows={4}
                required
                value={contactMessage}
                onChange={(event) => setContactMessage(event.target.value)}
                placeholder="Ask about opening hours, pricing, or availability..."
              />
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem' }}>
                <Button variant="secondary" onClick={() => setContactOpen(false)}>
                  Cancel
                </Button>
                <Button type="submit">Send Message</Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default BusinessDetail;
