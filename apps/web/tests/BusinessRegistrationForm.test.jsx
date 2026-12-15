import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { BusinessRegistrationForm } from '../src/components/map-listing/BusinessRegistrationForm.jsx';
import * as api from '../src/services/api.js';

async function fillValidBusinessForm(user) {
  await user.type(screen.getByLabelText(/business name/i), 'Sheger Coffee House');
  await user.selectOptions(screen.getByLabelText(/category/i), 'Cafe & Coffee');
  await user.type(screen.getByLabelText(/^address/i), 'Bole Medhanialem, Addis Ababa');
  await user.type(screen.getByLabelText(/phone number/i), '+251911234567');
  await user.type(screen.getByLabelText(/email address/i), 'hello@shegercoffee.et');
  await user.type(
    screen.getByLabelText(/description/i),
    'Freshly roasted Ethiopian coffee and pastries.'
  );
}

describe('BusinessRegistrationForm', () => {
  it('shows validation errors for required fields when submitted empty', async () => {
    const user = userEvent.setup();
    const registerSpy = vi.spyOn(api, 'registerBusiness');

    render(<BusinessRegistrationForm />);
    await user.click(screen.getByRole('button', { name: /register business/i }));

    expect(screen.getByText('Business name is required.')).toBeInTheDocument();
    expect(screen.getByText('Please select a category.')).toBeInTheDocument();
    expect(screen.getByText('Address is required.')).toBeInTheDocument();
    expect(screen.getByText('Phone number is required.')).toBeInTheDocument();
    expect(screen.getByText('Email address is required.')).toBeInTheDocument();
    expect(screen.getByText('Description is required.')).toBeInTheDocument();
    expect(registerSpy).not.toHaveBeenCalled();
  });

  it('validates email and phone format', async () => {
    const user = userEvent.setup();
    const registerSpy = vi.spyOn(api, 'registerBusiness');

    render(<BusinessRegistrationForm />);
    await user.type(screen.getByLabelText(/business name/i), 'Test Biz');
    await user.selectOptions(screen.getByLabelText(/category/i), 'Technology');
    await user.type(screen.getByLabelText(/^address/i), 'Piazza, Addis Ababa');
    await user.type(screen.getByLabelText(/phone number/i), '12345');
    await user.type(screen.getByLabelText(/email address/i), 'invalid-email');
    await user.type(screen.getByLabelText(/description/i), 'Software services.');

    await user.click(screen.getByRole('button', { name: /register business/i }));

    expect(
      screen.getByText(
        'Enter a valid phone number (e.g. +251911234567 or 0911234567).'
      )
    ).toBeInTheDocument();
    expect(screen.getByText('Enter a valid email address.')).toBeInTheDocument();
    expect(registerSpy).not.toHaveBeenCalled();
  });

  it('shows loading state and success message when API call succeeds', async () => {
    const user = userEvent.setup();
    let resolveRequest;
    const registerSpy = vi.spyOn(api, 'registerBusiness').mockImplementation(
      () =>
        new Promise((resolve) => {
          resolveRequest = resolve;
        })
    );

    render(<BusinessRegistrationForm />);
    await fillValidBusinessForm(user);

    await user.click(screen.getByRole('button', { name: /register business/i }));

    const loadingButton = screen.getByRole('button', { name: /submitting/i });
    expect(loadingButton).toBeDisabled();
    expect(registerSpy).toHaveBeenCalledTimes(1);

    resolveRequest({ id: 'bus-900', name: 'Sheger Coffee House' });

    await waitFor(() => {
      expect(screen.getByRole('status')).toHaveTextContent(
        'Business "Sheger Coffee House" registered successfully (ID: bus-900).'
      );
    });
    expect(screen.getByLabelText(/business name/i)).toHaveValue('');
  });

  it('shows error message when API call fails', async () => {
    const user = userEvent.setup();
    vi.spyOn(api, 'registerBusiness').mockRejectedValue(
      new Error('Server unavailable')
    );

    render(<BusinessRegistrationForm />);
    await fillValidBusinessForm(user);

    await user.click(screen.getByRole('button', { name: /register business/i }));

    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent('Server unavailable');
    });
  });
});
