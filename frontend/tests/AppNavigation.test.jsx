import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import App from '../src/App.jsx';
import * as api from '../src/services/api.js';

describe('Navigation', () => {
  it('navigates between Home, Map & Listings, Submissions, Register, and Reports', async () => {
    const user = userEvent.setup();
    vi.spyOn(api, 'getBusinesses').mockResolvedValue([
      {
        id: 'bus-001',
        name: 'Addis Coffee Roasters',
        category: 'Cafe & Coffee',
        sub_city: 'Bole',
        city: 'Addis Ababa',
        address: 'Bole, Addis Ababa',
        lat: 8.9974,
        lng: 38.7869,
        phone: '+251911000101',
        email: 'bole@addiscoffee.example.et',
        status: 'approved',
        rating: 4.9,
        reviewCount: 142,
      },
    ]);
    vi.spyOn(api, 'getListings').mockResolvedValue([]);
    vi.spyOn(api, 'getReportFilters').mockResolvedValue({
      category: ['Cafe & Coffee'],
      sub_city: ['Bole'],
      region: ['Addis Ababa'],
    });
    vi.spyOn(api, 'getReportSummary').mockResolvedValue({
      group_by: ['category', 'sub_city'],
      filters: {},
      total: 1,
      rows: [{ category: 'Cafe & Coffee', sub_city: 'Bole', count: 1 }],
    });

    render(
      <MemoryRouter initialEntries={['/']}>
        <App />
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByText('Addis Coffee Roasters')).toBeInTheDocument();
    });

    await user.click(screen.getByRole('link', { name: 'Map & Listings' }));
    expect(
      screen.getByRole('heading', { name: 'Map & Listings' })
    ).toBeInTheDocument();

    await user.click(screen.getByRole('link', { name: 'Submissions' }));
    expect(
      screen.getByRole('heading', { name: 'Listing Submissions' })
    ).toBeInTheDocument();

    await user.click(screen.getByRole('link', { name: 'Dashboard' }));
    expect(
      screen.getByRole('heading', { name: 'Report Dashboard' })
    ).toBeInTheDocument();

    await user.click(screen.getAllByRole('link', { name: 'Register Business' })[0]);
    expect(
      screen.getByRole('heading', { name: 'Business Registration' })
    ).toBeInTheDocument();

    await user.click(screen.getByRole('link', { name: 'Home' }));
    expect(
      screen.getByRole('heading', {
        name: /Find verified Ethiopian businesses by category and distance/i,
      })
    ).toBeInTheDocument();
  });
});
