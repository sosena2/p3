import { MapPin, Phone, Star } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Button, Card, StatusBadge } from './shared/index.js';

/**
 * Directory card summarizing a business with selection sync and link to details.
 */
export function BusinessCard({ business, selected = false, onSelect }) {
  return (
    <Card
      interactive={Boolean(onSelect)}
      selected={selected}
      onClick={() => onSelect?.(business.id)}
      title={business.name}
      subtitle={`${business.category}${business.sub_city ? ` · ${business.sub_city}` : ''}`}
      headerAction={<StatusBadge status={business.status} />}
      footer={
        <>
          <span
            className="font-mono tabular-nums"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.3rem',
              fontSize: '0.75rem',
              color: '#4b5563',
            }}
          >
            <Phone size={12} aria-hidden="true" />
            {business.phone || 'No phone'}
          </span>
          <Link
            to={`/business/${business.id}`}
            onClick={(event) => event.stopPropagation()}
          >
            <Button variant="secondary" size="sm">
              Details
            </Button>
          </Link>
        </>
      }
    >
      <p style={{ margin: '0 0 0.65rem', color: '#4b5563' }}>
        {business.description || 'Verified Ethiopian business directory entry.'}
      </p>
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '0.5rem',
          fontSize: '0.75rem',
          color: '#6b7280',
        }}
      >
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.25rem' }}>
          <MapPin size={13} aria-hidden="true" />
          {business.address || business.city}
        </span>
        {typeof business.rating === 'number' && (
          <span
            className="tabular-nums"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.25rem',
              fontWeight: 600,
              color: '#111827',
            }}
          >
            <Star size={13} fill="#fcdd09" color="#d4a000" aria-hidden="true" />
            {business.rating.toFixed(1)}
          </span>
        )}
      </div>
    </Card>
  );
}

export default BusinessCard;
