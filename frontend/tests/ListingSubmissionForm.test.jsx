import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { ListingSubmissionForm } from '../src/components/map-listing/ListingSubmissionForm.jsx';
import * as api from '../src/services/api.js';

const SAMPLE_BUSINESSES = [
  {
    id: 'bus-001',
    name: 'Addis Coffee Roasters',
    category: 'Cafe & Coffee',
    status: 'approved',
  },
  {
    id: 'bus-002',
    name: 'Zema Handloom Textiles',
    category: 'Retail & Crafts',
    status: 'pending',
  },
  {
    id: 'bus-003',
    name: 'Blue Star Laundry',
    category: 'Professional Services',
    status: 'rejected',
  },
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

  it('updates StatusBadge for Pending, Approved, and Rejected businesses', async () => {
    const user = userEvent.setup();
    render(<ListingSubmissionForm businesses={SAMPLE_BUSINESSES} />);

    const select = screen.getByLabelText(/registered business/i);

    await user.selectOptions(select, 'bus-002');
    expect(screen.getAllByText('Pending').length).toBeGreaterThan(0);

    await user.selectOptions(select, 'bus-001');
    expect(screen.getAllByText('Approved').length).toBeGreaterThan(0);

    await user.selectOptions(select, 'bus-003');
    expect(screen.getAllByText('Rejected').length).toBeGreaterThan(0);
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

    resolveSubmit({
      id: 'lst-050',
      title: 'Morning Espresso Special',
      status: 'pending',
    });

    await waitFor(() => {
      expect(screen.getByText(/Listing "Morning Espresso Special" submitted successfully/i)).toBeInTheDocument();
    });
  });

  it('shows error message when listing submission fails', async () => {
    const user = userEvent.setup();
    vi.spyOn(api, 'submitListing').mockRejectedValue(
      new Error('Validation failed on server')
    );

    render(<ListingSubmissionForm businesses={SAMPLE_BUSINESSES} />);

    await user.selectOptions(screen.getByLabelText(/registered business/i), 'bus-002');
    await user.type(screen.getByLabelText(/listing title/i), 'Handloom Showcase');
    await user.type(screen.getByLabelText(/operating hours/i), 'Mon-Fri 09:00 - 17:00');
    await user.type(
      screen.getByLabelText(/listing details/i),
      'Traditional woven scarves and cotton apparel.'
    );

    await user.click(screen.getByRole('button', { name: /submit listing/i }));

    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent(
        'Validation failed on server'
      );
    });
  });
});
