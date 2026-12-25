import { AlertTriangle, RefreshCw } from 'lucide-react';
import { Button } from './Button.jsx';

/**
 * Shared error state panel with optional retry action.
 */
export function ErrorState({
  title = 'Something went wrong',
  description = 'We could not load this information right now. Please try again.',
  onRetry,
  retryLabel = 'Try again',
}) {
  return (
    <div className="state-panel state-panel--error" role="alert">
      <div className="state-panel-icon" aria-hidden="true">
        <AlertTriangle size={22} />
      </div>
      <h3>{title}</h3>
      <p>{description}</p>
      {onRetry && (
        <Button
          variant="danger"
          size="sm"
          leftIcon={<RefreshCw size={14} />}
          onClick={onRetry}
        >
          {retryLabel}
        </Button>
      )}
    </div>
  );
}

export default ErrorState;
