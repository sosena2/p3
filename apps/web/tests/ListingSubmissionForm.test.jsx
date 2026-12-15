import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { ListingSubmissionForm } from '../src/components/map-listing/ListingSubmissionForm.jsx';
import * as api from '../src/services/api.js';

const SAMPLE_BUSINESSES = [
  { id: 'bus-001', name: 'Tomoca Coffee Bole', category: 'Cafe & Coffee' },
  { id: 'bus-002', name: 'Abyssinia Tech Hub', category: 'Technology' },
];

describe('ListingSubmissionForm', () => {
  it('validates required fields before submitting', async () => {
    const user = userEvent.setup();
    const submitSpy = vi.spyOn(api, 'submitListing');

    render(<ListingSubmissionForm businesses={SAMPLE_BUSINESSES} />);
    await user.click(screen.getByRole('button', { name: /submit listing/i }));

    expect(
      screen.getByText('Please select a registered business.')
    ).toBeInTheDocument();
    expect(screen.getByText('Listing title is required.')).toBeInTheDocument();
    expect(screen.getByText('Operating hours are required.')).toBeInTheDocument();
    expect(screen.getByText('Listing details are required.')).toBeInTheDocument();
    expect(submitSpy).not.toHaveBeenCalled();
  });

  it('shows loading state and success message when listing submission succeeds', async () => {
    const user = userEvent.setup();
    let resolveSubmit;
    const submitSpy = vi.spyOn(api, 'submitListing').mockImplementation(
      () =>
        new Promise((resolve) => {
          resolveSubmit = resolve;
        })
    );

    render(<ListingSubmissionForm businesses={SAMPLE_BUSINESSES} />);

    await user.selectOptions(screen.getByLabelText(/registered business/i), 'bus-001');
    await user.type(
      screen.getByLabelText(/listing title/i),
      'Morning Espresso Special'
    );
    await user.type(screen.getByLabelText(/operating hours/i), 'Mon-Sun 07:00 - 20:00');
    await user.type(
      screen.getByLabelText(/listing details/i),
      'Single-origin Yirgacheffe espresso and roasted beans.'
    );
    await user.type(screen.getByLabelText(/tags/i), 'coffee, bole');

    await user.click(screen.getByRole('button', { name: /submit listing/i }));

    expect(screen.getByRole('button', { name: /submitting/i })).toBeDisabled();
    expect(submitSpy).toHaveBeenCalledWith({
      businessId: 'bus-001',
      title: 'Morning Espresso Special',
      hours: 'Mon-Sun 07:00 - 20:00',
      summary: 'Single-origin Yirgacheffe espresso and roasted beans.',
      tags: ['coffee', 'bole'],
    });

    resolveSubmit({ id: 'lst-050', title: 'Morning Espresso Special' });

    await waitFor(() => {
      expect(screen.getByRole('status')).toHaveTextContent(
        'Listing "Morning Espresso Special" submitted successfully (ID: lst-050).'
      );
    });
  });

  it('shows error message when listing submission fails', async () => {
    const user = userEvent.setup();
    vi.spyOn(api, 'submitListing').mockRejectedValue(
      new Error('Validation failed on server')
    );

    render(<ListingSubmissionForm businesses={SAMPLE_BUSINESSES} />);

    await user.selectOptions(screen.getByLabelText(/registered business/i), 'bus-002');
    await user.type(screen.getByLabelText(/listing title/i), 'Cloud Consulting');
    await user.type(screen.getByLabelText(/operating hours/i), 'Mon-Fri 09:00 - 17:00');
    await user.type(
      screen.getByLabelText(/listing details/i),
      'Architecture reviews and software engineering.'
    );

    await user.click(screen.getByRole('button', { name: /submit listing/i }));

    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent(
        'Validation failed on server'
      );
    });
  });
});
