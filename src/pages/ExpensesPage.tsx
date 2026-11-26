import { useMemo, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useAppDispatch, useAppSelector } from '../store/hooks';
import { deleteExpense } from '../store/expensesSlice';
import { CATEGORIES, type Category, type Split } from '../types/expense';
import { calculateMemberBalances } from '../utils/balances';
import { formatPaiseToINR } from '../utils/money';

function formatSplitSummary(split: Split): string {
  if (split.type === 'equal') {
    const count = split.memberIds.length;
    return `Equally, ${count} ${count === 1 ? 'person' : 'people'}`;
  }
  const activeCount = Object.values(split.shares).filter((val) => val > 0).length;
  const label = split.type === 'exact' ? 'Exact' : 'Percentages';
  return `${label}, ${activeCount} ${activeCount === 1 ? 'person' : 'people'}`;
}

function getFlashMessage(state: unknown): string | null {
  if (typeof state === 'object' && state !== null && 'flashMessage' in state) {
    const record: Record<string, unknown> = Object.assign({}, state);
    return typeof record.flashMessage === 'string' ? record.flashMessage : null;
  }
  return null;
}

export function ExpensesPage() {
  const dispatch = useAppDispatch();
  const location = useLocation();
  const { members, expenses } = useAppSelector((state) => state.trip);

  const [selectedCategory, setSelectedCategory] = useState<'All' | Category>('All');
  const [dismissedFlash, setDismissedFlash] = useState(false);

  const flashMessage = dismissedFlash ? null : getFlashMessage(location.state);

  const memberNameById = useMemo(() => {
    const map: Record<string, string> = {};
    for (const m of members) {
      map[m.id] = m.name;
    }
    return map;
  }, [members]);

  const balances = useMemo(
    () => calculateMemberBalances(members, expenses),
    [members, expenses]
  );

  const filteredAndSortedExpenses = useMemo(() => {
    const matching =
      selectedCategory === 'All'
        ? expenses
        : expenses.filter((exp) => exp.category === selectedCategory);

    return [...matching].sort((a, b) => b.date.localeCompare(a.date));
  }, [expenses, selectedCategory]);

  const visibleTotalPaise = useMemo(
    () => filteredAndSortedExpenses.reduce((sum, exp) => sum + exp.amount, 0),
    [filteredAndSortedExpenses]
  );

  function handleDelete(id: string, description: string) {
    const confirmed = window.confirm(`Delete "${description}"?`);
    if (confirmed) {
      dispatch(deleteExpense(id));
    }
  }

  return (
    <div className="page-container">
      {flashMessage && (
        <div role="status" className="alert-success">
          <span>{flashMessage}</span>
          <button
            type="button"
            className="btn-text"
            onClick={() => setDismissedFlash(true)}
            aria-label="Dismiss notification"
          >
            Dismiss
          </button>
        </div>
      )}

      <section aria-labelledby="balances-heading" className="card">
        <h1 id="balances-heading" className="section-title">
          Balances
        </h1>
        <ul className="balance-grid">
          {balances.map((b) => {
            if (b.netPaise > 0) {
              return (
                <li key={b.memberId} className="balance-item positive">
                  <span className="member-name">{b.name}</span>
                  <span>gets back {formatPaiseToINR(b.netPaise)}</span>
                </li>
              );
            }
            if (b.netPaise < 0) {
              return (
                <li key={b.memberId} className="balance-item negative">
                  <span className="member-name">{b.name}</span>
                  <span>owes {formatPaiseToINR(Math.abs(b.netPaise))}</span>
                </li>
              );
            }
            return (
              <li key={b.memberId} className="balance-item settled">
                <span className="member-name">{b.name}</span>
                <span>settled up</span>
              </li>
            );
          })}
        </ul>
      </section>

      <section aria-labelledby="expenses-heading" className="card">
        <div className="section-header">
          <h2 id="expenses-heading" className="section-title">
            Expenses
          </h2>

          <div className="filter-bar">
            <label htmlFor="category-filter">Category:</label>
            <select
              id="category-filter"
              value={selectedCategory}
              onChange={(e) => {
                const val = e.target.value;
                if (val === 'All' || (CATEGORIES as readonly string[]).includes(val)) {
                  setSelectedCategory(val as 'All' | Category);
                }
              }}
            >
              <option value="All">All categories</option>
              {CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>
        </div>

        <p className="total-banner">
          Showing {filteredAndSortedExpenses.length}{' '}
          {filteredAndSortedExpenses.length === 1 ? 'expense' : 'expenses'} · Total:{' '}
          <strong>{formatPaiseToINR(visibleTotalPaise)}</strong>
        </p>

        {expenses.length === 0 ? (
          <div className="empty-state">
            <p>No expenses recorded yet.</p>
            <Link to="/expenses/new" className="btn-primary">
              Add your first expense
            </Link>
          </div>
        ) : filteredAndSortedExpenses.length === 0 ? (
          <div className="empty-state">
            <p>No expenses in {selectedCategory}.</p>
            <button
              type="button"
              className="btn-secondary"
              onClick={() => setSelectedCategory('All')}
            >
              Show all expenses
            </button>
          </div>
        ) : (
          <div className="table-wrapper">
            <table className="expenses-table">
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Description</th>
                  <th>Category</th>
                  <th>Paid by</th>
                  <th className="num-col">Amount</th>
                  <th>Split</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {filteredAndSortedExpenses.map((exp) => (
                  <tr key={exp.id}>
                    <td data-label="Date">{exp.date}</td>
                    <td data-label="Description">{exp.description}</td>
                    <td data-label="Category">
                      <span className="badge">{exp.category}</span>
                    </td>
                    <td data-label="Paid by">{memberNameById[exp.paidBy] ?? exp.paidBy}</td>
                    <td data-label="Amount" className="num-col">
                      {formatPaiseToINR(exp.amount)}
                    </td>
                    <td data-label="Split">{formatSplitSummary(exp.split)}</td>
                    <td data-label="Action">
                      <button
                        type="button"
                        className="btn-danger"
                        onClick={() => handleDelete(exp.id, exp.description)}
                        aria-label={`Delete ${exp.description}`}
                      >
                        Delete
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}