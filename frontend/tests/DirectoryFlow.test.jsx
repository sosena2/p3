import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import App from '../src/App.jsx';
import { resetMockStore } from '../src/services/api.js';

describe('Happy path: register -> submit listing -> see it in the list', () => {
  it('registers a business, submits a listing for it, and displays it in the listings view', async () => {
    vi.stubEnv('VITE_USE_MOCKS', 'true');
    resetMockStore();
    const user = userEvent.setup({ delay: null });

    render(
      <MemoryRouter initialEntries={['/register']}>
        <App />
      </MemoryRouter>
    );

    // Step 1: Register a new business
    await user.type(screen.getByLabelText(/business name/i), 'Lalibela Honey Co');
    await user.selectOptions(screen.getByLabelText(/category/i), 'Food & Grocery');
    await user.type(screen.getByLabelText(/^address/i), 'Bole Atlas, Addis Ababa');
    await user.type(screen.getByLabelText(/area \/ sub-city/i), 'Bole');
    await user.type(screen.getByLabelText(/phone number/i), '+251911889900');
    await user.type(screen.getByLabelText(/email address/i), 'hello@lalibelahoney.et');
    await user.type(
      screen.getByLabelText(/description/i),
      'Pure highland white honey and beeswax products.'
    );
    await user.click(screen.getByRole('button', { name: /register business/i }));

    await waitFor(() => {
      expect(
        screen.getByText(/Business "Lalibela Honey Co" registered successfully/i)
      ).toBeInTheDocument();
    });

    // Proceed to Listing Submission with the newly registered business pre-selected
    await user.click(
      screen.getByRole('button', { name: /submit listing for lalibela honey co/i })
    );

    await waitFor(() => {
      expect(
        screen.getByRole('heading', { name: 'Listing Submissions' })
      ).toBeInTheDocument();
    });

    await user.type(
      screen.getByLabelText(/listing title/i),
      'Organic White Honey Jars'
    );
    await user.type(screen.getByLabelText(/operating hours/i), 'Mon-Sat 08:30 - 19:00');
    await user.type(
      screen.getByLabelText(/listing details/i),
      'Raw Tigray and Amhara blossom honey in retail and wholesale jars.'
    );
    await user.click(screen.getByRole('button', { name: /submit listing/i }));

    await waitFor(() => {
      expect(
        screen.getByText(/Listing "Organic White Honey Jars" submitted successfully/i)
      ).toBeInTheDocument();
    });

    // Navigate to Map & Listings and confirm the registered business appears in the list
    await user.click(screen.getByRole('link', { name: 'Map & Listings' }));
    await waitFor(() => {
      expect(screen.getByText('Lalibela Honey Co')).toBeInTheDocument();
    });
  }, 15000);
});
