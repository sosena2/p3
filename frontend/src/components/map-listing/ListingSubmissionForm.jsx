import { useEffect, useState } from 'react';
import { getBusinesses, submitListing } from '../../services/api.js';
import { validateListingForm } from '../../services/validation.js';
import { Alert, Button, Card, Input, StatusBadge } from '../shared/index.js';

const INITIAL_VALUES = {
  businessId: '',
  title: '',
  hours: '',
  summary: '',
  tags: '',
};

const STATUS_GUIDANCE = {
  approved: {
    variant: 'success',
    text: 'Approved listings are live in directory search results and map markers.',
  },
  pending: {
    variant: 'warning',
    text: 'Pending listings are queued for moderator verification before appearing on the public map.',
  },
  rejected: {
    variant: 'error',
    text: 'Rejected listings require updates to address or contact details before resubmission.',
  },
};

/**
 * Form for creating a directory listing linked to a registered business,
 * displaying the business moderation StatusBadge (Pending / Approved / Rejected).
 */
export function ListingSubmissionForm({
  businesses: providedBusinesses,
  isLoadingBusinesses: externalLoading,
  initialBusinessId = '',
  onSuccess,
}) {
  const [businesses, setBusinesses] = useState(providedBusinesses || []);
  const [internalLoading, setInternalLoading] = useState(
    providedBusinesses === undefined
  );
  const [loadError, setLoadError] = useState('');

  const isLoadingBusinesses =
    externalLoading !== undefined ? externalLoading : internalLoading;

  const [values, setValues] = useState({
    ...INITIAL_VALUES,
    businessId: initialBusinessId ? String(initialBusinessId) : '',
  });
  const [errors, setErrors] = useState({});
  const [status, setStatus] = useState({ type: null, message: '' });
  const [submittedRecord, setSubmittedRecord] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (initialBusinessId) {
      setValues((prev) => ({
        ...prev,
        businessId: String(initialBusinessId),
      }));
    }
  }, [initialBusinessId]);

  useEffect(() => {
    if (providedBusinesses !== undefined) {
      setBusinesses(providedBusinesses);
      setInternalLoading(false);
      return;
    }

    let cancelled = false;
    async function loadBusinesses() {
      setInternalLoading(true);
      setLoadError('');
      try {
        const data = await getBusinesses();
        if (!cancelled) {
          setBusinesses(Array.isArray(data) ? data : []);
        }
      } catch (err) {
        if (!cancelled) {
          setLoadError(err?.message || 'Unable to load registered businesses.');
        }
      } finally {
        if (!cancelled) {
          setInternalLoading(false);
        }
      }
    }

    loadBusinesses();
    return () => {
      cancelled = true;
    };
  }, [providedBusinesses]);

  const selectedBusiness = businesses.find(
    (item) => String(item.id) === String(values.businessId)
  );
  const activeStatus = String(
    submittedRecord?.status || selectedBusiness?.status || 'pending'
  ).toLowerCase();
  const guidance = STATUS_GUIDANCE[activeStatus] || STATUS_GUIDANCE.pending;

  function handleChange(event) {
    const { name, value } = event.target;
    setValues((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) {
      setErrors((prev) => ({ ...prev, [name]: undefined }));
    }
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setStatus({ type: null, message: '' });

    const validationErrors = validateListingForm(values);
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }

    setErrors({});
    setIsSubmitting(true);

    try {
      const tags = values.tags
        .split(',')
        .map((tag) => tag.trim())
        .filter(Boolean);

      const created = await submitListing({
        businessId: values.businessId.trim(),
        title: values.title.trim(),
        hours: values.hours.trim(),
        summary: values.summary.trim(),
        tags,
      });

      setSubmittedRecord(created);
      setStatus({
        type: 'success',
        message: `Listing "${created.title}" submitted successfully (ID: ${created.id}).`,
      });
      setValues(INITIAL_VALUES);
      onSuccess?.(created);
    } catch (err) {
      setStatus({
        type: 'error',
        message: err?.message || 'Unable to submit listing. Please try again.',
      });
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <Card
      padding="lg"
      title="Submit a Directory Listing"
      subtitle="Select a registered business, review its moderation status, and add public listing details."
      headerAction={<StatusBadge status={activeStatus} size="md" />}
    >
      <form className="form-stack" onSubmit={handleSubmit} noValidate>
        {loadError && <Alert variant="error">{loadError}</Alert>}
        <Alert variant={status.type}>{status.message}</Alert>

        {(selectedBusiness || submittedRecord) && (
          <Alert variant={guidance.variant}>
            <div>
              <strong>Status: </strong>
              <StatusBadge status={activeStatus} />{' '}
              <span style={{ marginLeft: '0.35rem' }}>{guidance.text}</span>
            </div>
          </Alert>
        )}

        <Input
          as="select"
          label="Registered Business"
          name="businessId"
          value={values.businessId}
          onChange={handleChange}
          disabled={isLoadingBusinesses}
          required
          error={errors.businessId}
        >
          <option value="">
            {isLoadingBusinesses
              ? 'Loading businesses...'
              : 'Choose a registered business'}
          </option>
          {businesses.map((business) => (
            <option key={business.id} value={business.id}>
              {business.name} ({business.category})
            </option>
          ))}
        </Input>

        <div className="form-grid">
          <Input
            label="Listing Title"
            name="title"
            value={values.title}
            onChange={handleChange}
            placeholder="e.g. Specialty Coffee & Roastery"
            required
            error={errors.title}
          />

          <Input
            label="Operating Hours"
            name="hours"
            value={values.hours}
            onChange={handleChange}
            placeholder="e.g. Mon-Sat 08:00 - 20:00"
            required
            error={errors.hours}
          />
        </div>

        <Input
          as="textarea"
          label="Listing Details"
          name="summary"
          rows={4}
          value={values.summary}
          onChange={handleChange}
          placeholder="Highlight services, specialties, delivery availability, and landmark directions..."
          required
          error={errors.summary}
        />

        <Input
          label="Tags"
          name="tags"
          value={values.tags}
          onChange={handleChange}
          placeholder="coffee, delivery, bole"
          hint="Optional comma-separated keywords"
        />

        <div>
          <Button
            type="submit"
            isLoading={isSubmitting}
            disabled={isLoadingBusinesses}
          >
            Submit Listing
          </Button>
        </div>
      </form>
    </Card>
  );
}

export default ListingSubmissionForm;
