import { Card } from '../shared/index.js';

function BarChartCard({ title, subtitle, items, accent = 'green' }) {
  const maxCount = Math.max(...items.map((item) => item.count), 1);

  return (
    <Card padding="lg" title={title} subtitle={subtitle}>
      {items.length === 0 ? (
        <p className="field-hint">No chart data available for current filters.</p>
      ) : (
        <div className="bar-chart-list" role="list" aria-label={title}>
          {items.map((item) => {
            const widthPct = Math.max(4, Math.round((item.count / maxCount) * 100));
            return (
              <div key={item.name} className="bar-chart-row" role="listitem">
                <span className="bar-chart-label" title={item.name}>
                  {item.name}
                </span>
                <div className="bar-chart-track" aria-hidden="true">
                  <div
                    className={`bar-chart-fill${accent === 'gold' ? ' bar-chart-fill--gold' : ''}`}
                    style={{ width: `${widthPct}%` }}
                  />
                </div>
                <span className="bar-chart-count tabular-nums">{item.count}</span>
              </div>
            );
          })}
        </div>
      )}
    </Card>
  );
}

/**
 * Displays summary bar charts of businesses grouped by category and by area.
 */
export function ReportCharts({ byCategory = [], byArea = [] }) {
  return (
    <div className="charts-grid">
      <BarChartCard
        title="Businesses by Category"
        subtitle="Distribution across active directory sectors"
        items={byCategory}
        accent="green"
      />
      <BarChartCard
        title="Businesses by Area"
        subtitle="Concentration across Ethiopian sub-cities and regions"
        items={byArea}
        accent="gold"
      />
    </div>
  );
}

export default ReportCharts;
