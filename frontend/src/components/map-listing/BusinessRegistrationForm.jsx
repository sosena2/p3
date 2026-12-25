import { useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { registerBusiness } from '../../services/api.js';
import {
  BUSINESS_CATEGORIES,
  validateBusinessForm,
} from '../../services/validation.js';
import { Alert, Button, Card, Input } from '../shared/index.js';

const INITIAL_VALUES = {
  name: '',
  category: '',
  sub_city: '',
  address: '',
  phone: '',
  email: '',
  description: '',
};

/**
 * Form for registering a new Ethiopian business into the directory.
 */
export function BusinessRegistrationForm({ onSuccess, onProceedToListing }) {
  const [values, setValues] = useState(INITIAL_VALUES);
  const [errors, setErrors] = useState({});
  const [status, setStatus] = useState({ type: null, message: '' });
  const [createdBusiness, setCreatedBusiness] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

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
    setCreatedBusiness(null);

    const validationErrors = validateBusinessForm(values);
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }

    setErrors({});
    setIsSubmitting(true);

    try {
      const payload = {
        name: values.name.trim(),
        category: values.category.trim(),
        sub_city: values.sub_city.trim() || 'Bole',
        address: values.address.trim(),
        phone: values.phone.trim(),
        email: values.email.trim(),
        description: values.description.trim(),
      };
      const created = await registerBusiness(payload);
      setCreatedBusiness(created);
      setStatus({
        type: 'success',
        message: `Business "${created.name}" registered successfully (ID: ${created.id}).`,
      });
      setValues(INITIAL_VALUES);
      onSuccess?.(created);
    } catch (err) {
      setStatus({
        type: 'error',
        message: err?.message || 'Unable to register business. Please try again.',
      });
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <Card
      padding="lg"
      title="Register a Business"
      subtitle="Submit your business profile to appear in the Ethiopian Business Directory."
    >
      <form className="form-stack" onSubmit={handleSubmit} noValidate>
        <Alert variant={status.type}>{status.message}</Alert>

        <div className="form-grid">
          <Input
            label="Business Name"
            name="name"
            value={values.name}
            onChange={handleChange}
            placeholder="e.g. Addis Coffee Roasters"
            required
            error={errors.name}
          />

          <Input
            as="select"
            label="Category"
            name="category"
            value={values.category}
            onChange={handleChange}
            required
            error={errors.category}
          >
            <option value="">Select a category</option>
            {BUSINESS_CATEGORIES.map((category) => (
              <option key={category} value={category}>
                {category}
              </option>
            ))}
          </Input>
        </div>

        <div className="form-grid">
          <Input
            label="Address"
            name="address"
            value={values.address}
            onChange={handleChange}
            placeholder="Street, sub-city, city (e.g. Bole Rd, Addis Ababa)"
            required
            error={errors.address}
          />

          <Input
            label="Area / Sub-city"
            name="sub_city"
            value={values.sub_city}
            onChange={handleChange}
            placeholder="e.g. Bole, Arada, Kirkos"
          />
        </div>

        <div className="form-grid">
          <Input
            label="Phone Number"
            name="phone"
            type="tel"
            value={values.phone}
            onChange={handleChange}
            placeholder="+251911234567"
            hint="Use Ethiopian (+251 / 09...) or international format"
            required
            error={errors.phone}
          />

          <Input
            label="Email Address"
            name="email"
            type="email"
            value={values.email}
            onChange={handleChange}
            placeholder="contact@business.et"
            required
            error={errors.email}
          />
        </div>

        <Input
          as="textarea"
          label="Description"
          name="description"
          rows={4}
          value={values.description}
          onChange={handleChange}
          placeholder="Describe your products, services, and specialties..."
          required
          error={errors.description}
        />

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.75rem' }}>
          <Button type="submit" isLoading={isSubmitting}>
            Register Business
          </Button>
          {createdBusiness && onProceedToListing && (
            <Button
              type="button"
              variant="secondary"
              leftIcon={<ArrowRight size={15} />}
              onClick={() => onProceedToListing(createdBusiness)}
            >
              Submit Listing for {createdBusiness.name}
            </Button>
          )}
        </div>
      </form>
    </Card>
  );
}

export default BusinessRegistrationForm;
