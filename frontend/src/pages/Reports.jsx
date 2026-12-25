import { useEffect, useMemo, useState } from 'react';
import { FileSpreadsheet, FileText, RotateCcw } from 'lucide-react';
import { ReportCharts, ReportTable } from '../components/report-dashboard/index.js';
import {
  Alert,
  Button,
  EmptyState,
  ErrorState,
  Input,
  LoadingState,
} from '../components/shared/index.js';
import {
  exportReport,
  getReportFilters,
  getReportSummary,
} from '../services/api.js';

function aggregateByField(rows, field) {
  const totals = new Map();
  for (const row of rows) {
    const key = row[field] || 'Unspecified';
    totals.set(key, (totals.get(key) || 0) + Number(row.count || 0));
  }
  return Array.from(totals.entries())
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count);
}

function triggerFileDownload(blob, filename) {
  if (typeof URL?.createObjectURL !== 'function') {
    return;
  }
  const objectUrl = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = objectUrl;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(objectUrl);
}

/**
 * Admin Report Dashboard consuming report-service APIs for filtered summaries,
 * charts, paginated tables, and PDF / Excel exports.
 */
export function Reports() {
  const [filterOptions, setFilterOptions] = useState({
    category: [],
    sub_city: [],
    region: [],
  });
  const [filters, setFilters] = useState({
    category: '',
    subCity: '',
    status: '',
    startDate: '',
    endDate: '',
  });

  const [report, setReport] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');

  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(5);

  const [exportingType, setExportingType] = useState(null);
  const [exportStatus, setExportStatus] = useState({ type: null, message: '' });

  async function loadFilters() {
    try {
      const data = await getReportFilters();
      setFilterOptions({
        category: data?.category || [],
        sub_city: data?.sub_city || [],
        region: data?.region || [],
      });
    } catch {
      // Dropdown options remain optional if filter endpoint is restricted.
    }
  }

  async function loadReport(activeFilters = filters) {
    setIsLoading(true);
    setError('');
    try {
      const data = await getReportSummary({
        groupBy: 'category,sub_city',
        category: activeFilters.category,
        subCity: activeFilters.subCity,
        status: activeFilters.status,
        startDate: activeFilters.startDate,
        endDate: activeFilters.endDate,
      });
      setReport(data);
      setPage(1);
    } catch (err) {
      setError(err?.message || 'Unable to load directory analytics report.');
    } finally {
      setIsLoading(false);
    }
  }

  useEffect(() => {
    loadFilters();
  }, []);

  useEffect(() => {
    loadReport(filters);
  }, [
    filters.category,
    filters.subCity,
    filters.status,
    filters.startDate,
    filters.endDate,
  ]);

  const rows = report?.rows || [];
  const totalBusinesses = report?.total ?? 0;

  const byCategory = useMemo(() => aggregateByField(rows, 'category'), [rows]);
  const byArea = useMemo(() => aggregateByField(rows, 'sub_city'), [rows]);

  const hasFilters = Boolean(
    filters.category ||
      filters.subCity ||
      filters.status ||
      filters.startDate ||
      filters.endDate
  );

  function updateFilter(name, value) {
    setFilters((prev) => ({ ...prev, [name]: value }));
  }

  function resetFilters() {
    setFilters({
      category: '',
      subCity: '',
      status: '',
      startDate: '',
      endDate: '',
    });
  }

  async function handleExport(fileType) {
    setExportStatus({ type: null, message: '' });
    setExportingType(fileType);
    try {
      const { blob, filename } = await exportReport({
        fileType,
        groupBy: 'category,sub_city',
        category: filters.category,
        subCity: filters.subCity,
        status: filters.status,
        startDate: filters.startDate,
        endDate: filters.endDate,
      });
      triggerFileDownload(blob, filename);
      setExportStatus({
        type: 'success',
        message: `Downloaded ${fileType.toUpperCase()} report (${filename}).`,
      });
    } catch (err) {
      setExportStatus({
        type: 'error',
        message:
          err?.message || `Failed to export ${fileType.toUpperCase()} report.`,
      });
    } finally {
      setExportingType(null);
    }
  }

  return (
    <div className="stack-lg">
      <header className="page-header">
        <div>
          <h1>Report Dashboard</h1>
          <p>
            Analyze registered businesses by category, area, status, and date range.
            Export official PDF and Excel reports.
          </p>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.6rem' }}>
          <Button
            variant="danger"
            isLoading={exportingType === 'pdf'}
            disabled={isLoading || rows.length === 0 || Boolean(exportingType)}
            leftIcon={<FileText size={16} />}
            onClick={() => handleExport('pdf')}
          >
            Download PDF
          </Button>
          <Button
            variant="primary"
            isLoading={exportingType === 'xlsx'}
            disabled={isLoading || rows.length === 0 || Boolean(exportingType)}
            leftIcon={<FileSpreadsheet size={16} />}
            onClick={() => handleExport('xlsx')}
          >
            Download Excel
          </Button>
        </div>
      </header>

      <Alert variant={exportStatus.type}>{exportStatus.message}</Alert>

      <section className="filter-bar" aria-label="Report filters">
        <Input
          as="select"
          label="Category"
          name="category"
          value={filters.category}
          onChange={(event) => updateFilter('category', event.target.value)}
        >
          <option value="">All categories</option>
          {filterOptions.category.map((cat) => (
            <option key={cat} value={cat}>
              {cat}
            </option>
          ))}
        </Input>

        <Input
          as="select"
          label="Area / Sub-city"
          name="subCity"
          value={filters.subCity}
          onChange={(event) => updateFilter('subCity', event.target.value)}
        >
          <option value="">All areas</option>
          {filterOptions.sub_city.map((area) => (
            <option key={area} value={area}>
              {area}
            </option>
          ))}
        </Input>

        <Input
          as="select"
          label="Status"
          name="status"
          value={filters.status}
          onChange={(event) => updateFilter('status', event.target.value)}
        >
          <option value="">All statuses</option>
          <option value="approved">Approved</option>
          <option value="pending">Pending</option>
          <option value="rejected">Rejected</option>
        </Input>

        <Input
          type="date"
          label="From Date"
          name="startDate"
          value={filters.startDate}
          onChange={(event) => updateFilter('startDate', event.target.value)}
        />

        <Input
          type="date"
          label="To Date"
          name="endDate"
          value={filters.endDate}
          onChange={(event) => updateFilter('endDate', event.target.value)}
        />

        {hasFilters && (
          <Button
            variant="secondary"
            leftIcon={<RotateCcw size={14} />}
            onClick={resetFilters}
          >
            Reset filters
          </Button>
        )}
      </section>

      {isLoading && <LoadingState label="Loading report analytics..." count={3} />}

      {!isLoading && error && (
        <ErrorState
          title="Could not load analytics report"
          description={error}
          onRetry={() => loadReport(filters)}
        />
      )}

      {!isLoading && !error && rows.length === 0 && (
        <EmptyState
          title="No report data matches your filters"
          description="Adjust the category, area, status, or date range filter to populate charts and downloadable results."
          actionLabel="Reset filters"
          onAction={resetFilters}
        />
      )}

      {!isLoading && !error && rows.length > 0 && (
        <>
          <section className="stats-grid" aria-label="Report summary metrics">
            <div className="stat-card">
              <span className="stat-label">Total Businesses</span>
              <span className="stat-value">{totalBusinesses}</span>
              <span className="stat-hint">Matching active filters</span>
            </div>
            <div className="stat-card">
              <span className="stat-label">Categories Represented</span>
              <span className="stat-value">{byCategory.length}</span>
              <span className="stat-hint">Grouped industry sectors</span>
            </div>
            <div className="stat-card">
              <span className="stat-label">Areas Covered</span>
              <span className="stat-value">{byArea.length}</span>
              <span className="stat-hint">Sub-cities &amp; regional hubs</span>
            </div>
          </section>

          <ReportCharts byCategory={byCategory} byArea={byArea} />

          <ReportTable
            rows={rows}
            page={page}
            pageSize={pageSize}
            onPageChange={setPage}
            onPageSizeChange={(nextSize) => {
              setPageSize(nextSize);
              setPage(1);
            }}
          />
        </>
      )}
    </div>
  );
}

export default Reports;
