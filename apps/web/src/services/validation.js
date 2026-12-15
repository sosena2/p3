export const BUSINESS_CATEGORIES = [
  'Cafe & Coffee',
  'Technology',
  'Retail & Crafts',
  'Food & Grocery',
  'Healthcare',
  'Hospitality',
  'Professional Services',
];

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_PATTERN = /^(?:\+251[1-9]\d{8}|0[1-9]\d{8}|\+[1-9]\d{7,14})$/;

export function isValidEmail(value) {
  return EMAIL_PATTERN.test(String(value || '').trim());
}

export function isValidPhone(value) {
  const normalized = String(value || '').replace(/[\s()-]/g, '');
  return PHONE_PATTERN.test(normalized);
}

/**
 * Validates the Business Registration form payload and returns a map of field errors.
 */
export function validateBusinessForm(values) {
  const errors = {};

  if (!values.name?.trim()) {
    errors.name = 'Business name is required.';
  }
  if (!values.category?.trim()) {
    errors.category = 'Please select a category.';
  }
  if (!values.address?.trim()) {
    errors.address = 'Address is required.';
  }

  const phone = values.phone?.trim() || '';
  if (!phone) {
    errors.phone = 'Phone number is required.';
  } else if (!isValidPhone(phone)) {
    errors.phone = 'Enter a valid phone number (e.g. +251911234567 or 0911234567).';
  }

  const email = values.email?.trim() || '';
  if (!email) {
    errors.email = 'Email address is required.';
  } else if (!isValidEmail(email)) {
    errors.email = 'Enter a valid email address.';
  }

  if (!values.description?.trim()) {
    errors.description = 'Description is required.';
  }

  return errors;
}

/**
 * Validates the Listing Submission form payload and returns a map of field errors.
 */
export function validateListingForm(values) {
  const errors = {};

  if (!values.businessId?.trim()) {
    errors.businessId = 'Please select a registered business.';
  }
  if (!values.title?.trim()) {
    errors.title = 'Listing title is required.';
  }
  if (!values.summary?.trim()) {
    errors.summary = 'Listing details are required.';
  }
  if (!values.hours?.trim()) {
    errors.hours = 'Operating hours are required.';
  }

  return errors;
}
