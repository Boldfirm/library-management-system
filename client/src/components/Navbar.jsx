import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { useReadingList } from '../context/ReadingListContext.jsx';

export default function Navbar() {
  const { user, isAuthenticated, logout } = useAuth();
  const { readingList } = useReadingList();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  const navLinkClass = ({ isActive }) =>
    `inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium transition ${
      isActive
        ? 'bg-indigo-800/90 text-white'
        : 'text-indigo-100 hover:text-white hover:bg-indigo-900/70'
    }`;

  return (
    <header className="bg-indigo-950 text-white shadow-md">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3 flex flex-wrap items-center justify-between gap-4">
        <Link
          to="/"
          className="flex items-center gap-2.5 font-bold text-xl tracking-tight hover:text-indigo-200 transition"
        >
          <span className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-indigo-600 text-white text-sm font-extrabold">
            LB
          </span>
          <span>Sovereign Library Catalog</span>
        </Link>

        <nav
          aria-label="Primary navigation"
          className="flex flex-wrap items-center gap-2 sm:gap-3"
        >
          <NavLink to="/" end className={navLinkClass}>
            Catalog
          </NavLink>

          <NavLink to="/reading-list" className={navLinkClass}>
            <span>Reading List</span>
            <span
              data-testid="reading-list-badge"
              className="inline-flex items-center justify-center min-w-5 h-5 px-1.5 rounded-full bg-indigo-500 text-white text-xs font-bold"
            >
              {readingList.length}
            </span>
          </NavLink>

          <NavLink to="/book-space" className={navLinkClass}>
            Space Booking
          </NavLink>

          {isAuthenticated && (user?.role === 'LIBRARIAN' || user?.role === 'ADMIN') && (
            <NavLink to="/admin" className={navLinkClass}>
              Admin
            </NavLink>
          )}

          <div className="h-5 w-px bg-indigo-800 hidden sm:block mx-1" aria-hidden="true" />

          {isAuthenticated ? (
            <div className="flex items-center gap-3">
              <span className="text-sm text-indigo-100 font-medium">
                {user?.name || user?.email || 'Member'}
              </span>
              <button
                type="button"
                onClick={handleLogout}
                className="rounded-lg border border-indigo-400/40 bg-indigo-900/60 px-3 py-1.5 text-sm font-semibold text-white hover:bg-indigo-800 transition cursor-pointer"
              >
                Logout
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <NavLink to="/login" className={navLinkClass}>
                Login
              </NavLink>
              <Link
                to="/register"
                className="inline-flex items-center rounded-lg bg-indigo-600 px-3.5 py-1.5 text-sm font-semibold text-white hover:bg-indigo-500 transition"
              >
                Register
              </Link>
            </div>
          )}
        </nav>
      </div>
    </header>
  );
}
