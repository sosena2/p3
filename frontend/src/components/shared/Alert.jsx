/**
 * Shared status banner for loading, success, and error feedback.
 */
export function Alert({ variant = 'info', children }) {
  if (!children) {
    return null;
  }

  const role = variant === 'error' ? 'alert' : 'status';

  return (
    <div className={`alert alert-${variant}`} role={role}>
      {children}
    </div>
  );
}

export default Alert;
