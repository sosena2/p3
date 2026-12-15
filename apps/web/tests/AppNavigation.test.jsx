import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import App from '../src/App.jsx';
import * as api from '../src/services/api.js';

describe('Navigation', () => {
  it('navigates between Home, Register, and Listings routes', async () => {
    const user = userEvent.setup();
    vi.spyOn(api, 'getBusinesses').mockResolvedValue([
      {
        id: 'bus-001',
        name: 'Tomoca Coffee Bole',
        category: 'Cafe & Coffee',
        address: 'Bole, Addis Ababa',
        lat: 8.9974,
        lng: 38.7869,
        phone: '+251911234567',
        email: 'bole@tomocacoffee.et',
        status: 'approved',
      },
    ]);
    vi.spyOn(api, 'getListings').mockResolvedValue([]);

    render(
      <MemoryRouter initialEntries={['/']}>
        <App />
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByText('Tomoca Coffee Bole')).toBeInTheDocument();
    });

    await user.click(screen.getByRole('link', { name: 'Register' }));
    expect(
      screen.getByRole('heading', { name: 'Business Registration' })
    ).toBeInTheDocument();

    await user.click(screen.getByRole('link', { name: 'Listings' }));
    expect(
      screen.getByRole('heading', { name: 'Directory Listings' })
    ).toBeInTheDocument();

    await user.click(screen.getByRole('link', { name: 'Home' }));
    expect(
      screen.getByRole('heading', { name: 'Registered Businesses' })
    ).toBeInTheDocument();
  });
});
