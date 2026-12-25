import { useState } from 'react';
import { Menu, X } from 'lucide-react';
import { Link, NavLink } from 'react-router-dom';

const NAV_ITEMS = [
  { to: '/', label: 'Home', end: true },
  { to: '/listings', label: 'Map & Listings' },
  { to: '/submissions', label: 'Submissions' },
  { to: '/reports', label: 'Reports' },
];

/**
 * Sticky top navigation bar matching the Ethiopian Business Directory header.
 */
export function Navbar() {
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <header className="navbar">
      <div className="eth-tricolor-bar" aria-hidden="true" />
      <div className="navbar-inner">
        <Link to="/" className="brand" onClick={() => setMenuOpen(false)}>
          <span className="brand-mark" aria-hidden="true">
            ET
          </span>
          <span>Ethiopian Directory</span>
        </Link>

        <nav className="nav-links" aria-label="Primary navigation">
          {NAV_ITEMS.map(({ to, label, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) =>
                isActive ? 'nav-link active' : 'nav-link'
              }
            >
              {label}
            </NavLink>
          ))}
        </nav>

        <div className="nav-actions">
          <Link
            to="/register"
            className="btn btn-primary btn-sm nav-actions-desktop"
          >
            Register Business
          </Link>

          <button
            type="button"
            className="nav-mobile-toggle"
            aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen((prev) => !prev)}
          >
            {menuOpen ? <X size={18} /> : <Menu size={18} />}
          </button>
        </div>
      </div>

      {menuOpen && (
        <div className="nav-mobile-drawer open">
          <nav aria-label="Mobile navigation" className="stack-sm">
            {NAV_ITEMS.map(({ to, label, end }) => (
              <NavLink
                key={to}
                to={to}
                end={end}
                onClick={() => setMenuOpen(false)}
                className={({ isActive }) =>
                  isActive ? 'nav-link active' : 'nav-link'
                }
              >
                {label}
              </NavLink>
            ))}
            <Link
              to="/register"
              className="btn btn-primary btn-sm btn-full"
              onClick={() => setMenuOpen(false)}
            >
              Register Business
            </Link>
          </nav>
        </div>
      )}
    </header>
  );
}

export default Navbar;
