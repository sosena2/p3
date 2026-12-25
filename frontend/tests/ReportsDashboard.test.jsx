import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { Reports } from '../src/pages/Reports.jsx';
import * as api from '../src/services/api.js';

const MOCK_ROWS = [
  { category: 'Cafe & Coffee', sub_city: 'Bole', region: 'Addis Ababa', count: 4 },
  { category: 'Technology', sub_city: 'Arada', region: 'Addis Ababa', count: 3 },
  { category: 'Healthcare', sub_city: 'Yeka', region: 'Addis Ababa', count: 2 },
  { category: 'Food & Grocery', sub_city: 'Kirkos', region: 'Addis Ababa', count: 5 },
  { category: 'Hospitality', sub_city: 'Hawassa Tabor', region: 'Sidama', count: 2 },
  { category: 'Retail & Crafts', sub_city: 'Gullele', region: 'Addis Ababa', count: 1 },
];

describe('Reports Dashboard', () => {
  it('renders charts, paginated table, filters, and empty state', async () => {
    const user = userEvent.setup();
    vi.spyOn(api, 'getReportFilters').mockResolvedValue({
      category: ['Cafe & Coffee', 'Healthcare', 'Technology'],
      sub_city: ['Arada', 'Bole', 'Yeka'],
      region: ['Addis Ababa', 'Sidama'],
    });

    const summarySpy = vi
      .spyOn(api, 'getReportSummary')
      .mockResolvedValueOnce({
        group_by: ['category', 'sub_city'],
        filters: {},
        total: 17,
        rows: MOCK_ROWS,
      })
      .mockResolvedValueOnce({
        group_by: ['category', 'sub_city'],
        filters: { category: 'Healthcare' },
        total: 0,
        rows: [],
      });

    render(<Reports />);

    await waitFor(() => {
      expect(screen.getByText('Businesses by Category')).toBeInTheDocument();
    });
    expect(screen.getByText('Businesses by Area')).toBeInTheDocument();
    expect(screen.getByText('Page 1 of 2')).toBeInTheDocument();

    // Pagination advances to page 2
    await user.click(screen.getByRole('button', { name: /next/i }));
    expect(screen.getByText('Page 2 of 2')).toBeInTheDocument();
    expect(within(screen.getByRole('table')).getByText('Gullele')).toBeInTheDocument();

    // Selecting a filter triggers report fetch and renders empty state when 0 rows
    await user.selectOptions(screen.getByLabelText(/^category/i), 'Healthcare');
    await waitFor(() => {
      expect(screen.getByText('No report data matches your filters')).toBeInTheDocument();
    });
    expect(summarySpy).toHaveBeenLastCalledWith(
      expect.objectContaining({ category: 'Healthcare' })
    );
  });

  it('handles Download PDF and Download Excel loading, success, and error states', async () => {
    const user = userEvent.setup();
    vi.spyOn(api, 'getReportFilters').mockResolvedValue({
      category: ['Cafe & Coffee'],
      sub_city: ['Bole'],
      region: ['Addis Ababa'],
    });
    vi.spyOn(api, 'getReportSummary').mockResolvedValue({
      group_by: ['category', 'sub_city'],
      filters: {},
      total: 4,
      rows: [MOCK_ROWS[0]],
    });

    let resolvePdf;
    const exportSpy = vi
      .spyOn(api, 'exportReport')
      .mockImplementationOnce(
        () =>
          new Promise((resolve) => {
            resolvePdf = resolve;
          })
      )
      .mockRejectedValueOnce(new Error('Report service unavailable'));

    render(<Reports />);

    await waitFor(() => {
      expect(screen.getByText('Aggregated Report Results')).toBeInTheDocument();
    });

    // PDF export loading -> success
    await user.click(screen.getByRole('button', { name: /download pdf/i }));
    expect(screen.getByRole('button', { name: /submitting/i })).toBeDisabled();

    resolvePdf({
      blob: new Blob(['pdf'], { type: 'application/pdf' }),
      filename: 'directory_report.pdf',
    });

    await waitFor(() => {
      expect(screen.getByText(/Downloaded PDF report/i)).toBeInTheDocument();
    });

    // Excel export failure -> error alert
    await user.click(screen.getByRole('button', { name: /download excel/i }));
    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent(
        'Report service unavailable'
      );
    });
    expect(exportSpy).toHaveBeenCalledTimes(2);
  });
});
