/**
 * Shared skeleton loading indicator for directory lists, maps, and dashboards.
 */
export function LoadingState({ label = 'Loading...', count = 3 }) {
  return (
    <div className="stack-sm" role="status" aria-busy="true" aria-label={label}>
      {Array.from({ length: count }).map((_, index) => (
        <div key={index} className="card stack-sm">
          <div className="skeleton-line" style={{ width: '42%' }} />
          <div className="skeleton-line" style={{ width: '78%' }} />
          <div className="skeleton-line" style={{ width: '60%' }} />
        </div>
      ))}
      <span className="field-hint">{label}</span>
    </div>
  );
}

export default LoadingState;
