import { SearchX } from 'lucide-react';
import { Button } from './Button.jsx';

/**
 * Shared empty-state panel shown when queries or filters return no records.
 */
export function EmptyState({
  title = 'No results found',
  description = 'Try adjusting your search or filter criteria.',
  actionLabel,
  onAction,
}) {
  return (
    <div className="state-panel">
      <div className="state-panel-icon" aria-hidden="true">
        <SearchX size={22} />
      </div>
      <h3>{title}</h3>
      <p>{description}</p>
      {actionLabel && onAction && (
        <Button variant="primary" size="sm" onClick={onAction}>
          {actionLabel}
        </Button>
      )}
    </div>
  );
}

export default EmptyState;
