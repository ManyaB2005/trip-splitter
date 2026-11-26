import { NavLink } from 'react-router-dom';

export function Navbar() {
  return (
    <header className="navbar">
      <div className="navbar-inner">
        <span className="brand">Trip Splitter</span>
        <nav aria-label="Primary navigation" className="nav-links">
          <NavLink
            to="/"
            end
            className={({ isActive }) => (isActive ? 'nav-link active' : 'nav-link')}
          >
            Expenses
          </NavLink>
          <NavLink
            to="/expenses/new"
            className={({ isActive }) => (isActive ? 'nav-link active' : 'nav-link')}
          >
            Add expense
          </NavLink>
        </nav>
      </div>
    </header>
  );
}