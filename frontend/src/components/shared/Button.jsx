/**
 * Reusable button component with primary, secondary, danger, and ghost variants.
 */
export function Button({
  children,
  type = 'button',
  variant = 'primary',
  size = 'md',
  isLoading = false,
  loading = false,
  fullWidth = false,
  leftIcon = null,
  disabled = false,
  className = '',
  ...props
}) {
  const busy = Boolean(isLoading || loading);
  const classes = [
    'btn',
    `btn-${variant}`,
    size !== 'md' ? `btn-${size}` : '',
    fullWidth ? 'btn-full' : '',
    className,
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <button
      type={type}
      className={classes}
      disabled={disabled || busy}
      aria-busy={busy || undefined}
      {...props}
    >
      {!busy && leftIcon}
      {busy ? 'Submitting...' : children}
    </button>
  );
}

export default Button;
