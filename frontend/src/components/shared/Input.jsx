import { useId } from 'react';

/**
 * Reusable form field supporting input, textarea, and select controls with
 * consistent labels, hints, and accessible validation error messages.
 */
export function Input({
  label,
  name,
  id,
  as = 'input',
  type = 'text',
  required = false,
  error,
  hint,
  className = '',
  children,
  ...props
}) {
  const generatedId = useId();
  const controlId = id || name || generatedId;
  const errorId = error ? `${controlId}-error` : undefined;
  const hintId = hint ? `${controlId}-hint` : undefined;
  const describedBy = [hintId, errorId].filter(Boolean).join(' ') || undefined;

  const controlClass = [
    'field-control',
    error ? 'field-control--error' : '',
    className,
  ]
    .filter(Boolean)
    .join(' ');

  const ControlTag = as;

  return (
    <div className="field">
      {label && (
        <label className="field-label" htmlFor={controlId}>
          {label}
          {required && (
            <span className="field-required" aria-hidden="true">
              *
            </span>
          )}
        </label>
      )}
      <ControlTag
        id={controlId}
        name={name}
        type={as === 'input' ? type : undefined}
        required={required}
        aria-invalid={Boolean(error)}
        aria-describedby={describedBy}
        className={controlClass}
        {...props}
      >
        {children}
      </ControlTag>
      {hint && !error && (
        <span id={hintId} className="field-hint">
          {hint}
        </span>
      )}
      {error && (
        <span id={errorId} className="field-error" role="alert">
          {error}
        </span>
      )}
    </div>
  );
}

export default Input;
