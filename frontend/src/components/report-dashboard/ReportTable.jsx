import { Button, Card } from '../shared/index.js';

/**
 * Paginated results table for aggregated directory report rows.
 */
export function ReportTable({
  rows = [],
  page = 1,
  pageSize = 5,
  onPageChange,
  onPageSizeChange,
}) {
  const totalPages = Math.max(1, Math.ceil(rows.length / pageSize));
  const safePage = Math.min(Math.max(1, page), totalPages);
  const startIdx = (safePage - 1) * pageSize;
  const pageRows = rows.slice(startIdx, startIdx + pageSize);

  return (
    <Card
      padding="lg"
      title="Aggregated Report Results"
      subtitle={`Showing ${rows.length === 0 ? 0 : startIdx + 1}–${Math.min(
        startIdx + pageSize,
        rows.length
      )} of ${rows.length} grouped rows`}
      headerAction={
        onPageSizeChange && (
          <label
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.4rem',
              fontSize: '0.75rem',
              color: '#4b5563',
            }}
          >
            <span>Rows:</span>
            <select
              aria-label="Rows per page"
              value={pageSize}
              onChange={(event) => onPageSizeChange(Number(event.target.value))}
              className="field-control"
              style={{ width: 'auto', padding: '0.3rem 0.5rem' }}
            >
              <option value={5}>5</option>
              <option value={10}>10</option>
              <option value={25}>25</option>
            </select>
          </label>
        )
      }
    >
      <div className="table-wrap">
        <table className="data-table">
          <thead>
            <tr>
              <th>Category</th>
              <th>Area / Sub-city</th>
              <th>Region</th>
              <th style={{ textAlign: 'right' }}>Businesses</th>
            </tr>
          </thead>
          <tbody>
            {pageRows.map((row, index) => (
              <tr key={`${row.category || 'all'}-${row.sub_city || 'all'}-${index}`}>
                <td>{row.category || 'All categories'}</td>
                <td>{row.sub_city || 'All areas'}</td>
                <td>{row.region || '—'}</td>
                <td
                  className="font-mono tabular-nums"
                  style={{ textAlign: 'right', fontWeight: 600 }}
                >
                  {row.count}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="pagination-bar">
        <span className="tabular-nums">
          Page {safePage} of {totalPages}
        </span>
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <Button
            variant="secondary"
            size="sm"
            disabled={safePage <= 1}
            onClick={() => onPageChange(safePage - 1)}
          >
            Previous
          </Button>
          <Button
            variant="secondary"
            size="sm"
            disabled={safePage >= totalPages}
            onClick={() => onPageChange(safePage + 1)}
          >
            Next
          </Button>
        </div>
      </div>
    </Card>
  );
}

export default ReportTable;
