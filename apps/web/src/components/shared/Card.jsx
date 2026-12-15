/**
 * Reusable surface container with optional header, action slot, and footer.
 */
export function Card({ title, subtitle, headerAction, footer, children, className = '' }) {
  const classes = ['card', className].filter(Boolean).join(' ');

  return (
    <section className={classes}>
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
