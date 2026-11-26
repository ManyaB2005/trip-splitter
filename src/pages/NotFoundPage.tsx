import { Link } from 'react-router-dom';

export function NotFoundPage() {
  return (
    <div className="page-container">
      <section className="card empty-state">
        <h1>Page not found</h1>
        <p>The page you are looking for does not exist.</p>
        <Link to="/" className="btn-primary">
          Back to Expenses
        </Link>
      </section>
    </div>
  );
}