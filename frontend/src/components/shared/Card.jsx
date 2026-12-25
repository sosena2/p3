/**
 * Reusable surface container with optional header, action slot, interactive state, and footer.
 */
export function Card({
  title,
  subtitle,
  headerAction,
  footer,
  interactive = false,
  selected = false,
  padding = 'md',
  onClick,
  children,
  className = '',
}) {
  const classes = [
    'card',
    interactive ? 'card--interactive' : '',
    selected ? 'card--selected' : '',
    padding === 'lg' ? 'card--pad-lg' : '',
    className,
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <section className={classes} onClick={onClick}>
      {(title || subtitle || headerAction) && (
        <header className="card-header">
          <div>
            {title && <h2 className="card-title">{title}</h2>}
            {subtitle && <p className="card-subtitle">{subtitle}</p>}
          </div>
          {headerAction}
        </header>
      )}
      <div className="card-body">{children}</div>
      {footer && <footer className="card-footer">{footer}</footer>}
    </section>
  );
}

export default Card;
