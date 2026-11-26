import { useMemo, useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAppDispatch, useAppSelector } from '../store/hooks';
import { addExpense } from '../store/expensesSlice';
import { CATEGORIES } from '../types/expense';
import { formatPaiseToINR, parseRupeesToPaise } from '../utils/money';
import {
  getTodayDateString,
  validateExpenseForm,
  type ExpenseFormErrors,
  type SplitType,
} from '../utils/validation';

function createExpenseId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `e-${crypto.randomUUID()}`;
  }
  return `e-${Date.now()}`;
}

export function AddExpensePage() {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const members = useAppSelector((state) => state.trip.members);

  const [description, setDescription] = useState('');
  const [amount, setAmount] = useState('');
  const [paidBy, setPaidBy] = useState(members[0]?.id ?? '');
  const [date, setDate] = useState(() => getTodayDateString());
  const [category, setCategory] = useState<string>('Food');
  const [splitType, setSplitType] = useState<SplitType>('equal');
  const [equalMemberIds, setEqualMemberIds] = useState<string[]>(() =>
    members.map((m) => m.id)
  );
  const [exactShares, setExactShares] = useState<Record<string, string>>({});
  const [percentShares, setPercentShares] = useState<Record<string, string>>({});
  const [errors, setErrors] = useState<ExpenseFormErrors>({});

  const liveSplitStatus = useMemo(() => {
    if (splitType === 'exact') {
      const targetPaise = parseRupeesToPaise(amount);
      if (targetPaise === null || targetPaise <= 0) return null;

      let assignedPaise = 0;
      for (const m of members) {
        const raw = (exactShares[m.id] ?? '').trim();
        const parsed = raw === '' ? 0 : parseRupeesToPaise(raw);
        if (parsed === null || parsed < 0) return null;
        assignedPaise += parsed;
      }

      const diff = targetPaise - assignedPaise;
      if (diff === 0) return 'Exact amount matched';
      return diff > 0
        ? `${formatPaiseToINR(diff)} left to assign`
        : `${formatPaiseToINR(Math.abs(diff))} over`;
    }

    if (splitType === 'percent') {
      let totalBps = 0;
      for (const m of members) {
        const raw = (percentShares[m.id] ?? '').trim();
        if (raw === '') continue;
        const num = Number(raw);
        if (!Number.isFinite(num) || num < 0) return null;
        totalBps += Math.round(num * 100);
      }
      const diffPct = Math.abs(10000 - totalBps) / 100;
      if (totalBps === 10000) return '100.00% assigned';
      return totalBps < 10000
        ? `${diffPct.toFixed(2)}% left to assign`
        : `${diffPct.toFixed(2)}% over`;
    }

    return null;
  }, [splitType, amount, members, exactShares, percentShares]);

  function toggleEqualMember(memberId: string) {
    setEqualMemberIds((prev) =>
      prev.includes(memberId) ? prev.filter((id) => id !== memberId) : [...prev, memberId]
    );
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const result = validateExpenseForm(
      {
        description,
        amount,
        paidBy,
        date,
        category,
        splitType,
        equalMemberIds,
        exactShares,
        percentShares,
      },
      members
    );

    if (!result.data) {
      setErrors(result.errors);
      return;
    }

    dispatch(
      addExpense({
        id: createExpenseId(),
        ...result.data,
      })
    );

    navigate('/', {
      state: { flashMessage: `Added "${result.data.description}"` },
    });
  }

  return (
    <div className="page-container">
      <section className="card form-card" aria-labelledby="add-expense-heading">
        <h1 id="add-expense-heading" className="section-title">
          Add expense
        </h1>

        <form onSubmit={handleSubmit} noValidate className="expense-form">
          <div className="form-group">
            <label htmlFor="expense-description">Description</label>
            <input
              id="expense-description"
              type="text"
              maxLength={80}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              aria-invalid={Boolean(errors.description)}
              aria-describedby={errors.description ? 'error-description' : undefined}
              placeholder="e.g., Beach shack dinner"
            />
            {errors.description && (
              <p id="error-description" className="field-error" role="alert">
                {errors.description}
              </p>
            )}
          </div>

          <div className="form-row">
            <div className="form-group">
              <label htmlFor="expense-amount">Amount (₹)</label>
              <input
                id="expense-amount"
                type="text"
                inputMode="decimal"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                aria-invalid={Boolean(errors.amount)}
                aria-describedby={errors.amount ? 'error-amount' : undefined}
                placeholder="0.00"
              />
              {errors.amount && (
                <p id="error-amount" className="field-error" role="alert">
                  {errors.amount}
                </p>
              )}
            </div>

            <div className="form-group">
              <label htmlFor="expense-paid-by">Paid by</label>
              <select
                id="expense-paid-by"
                value={paidBy}
                onChange={(e) => setPaidBy(e.target.value)}
                aria-invalid={Boolean(errors.paidBy)}
                aria-describedby={errors.paidBy ? 'error-paid-by' : undefined}
              >
                <option value="">Select member</option>
                {members.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.name}
                  </option>
                ))}
              </select>
              {errors.paidBy && (
                <p id="error-paid-by" className="field-error" role="alert">
                  {errors.paidBy}
                </p>
              )}
            </div>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label htmlFor="expense-date">Date</label>
              <input
                id="expense-date"
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                aria-invalid={Boolean(errors.date)}
                aria-describedby={errors.date ? 'error-date' : undefined}
              />
              {errors.date && (
                <p id="error-date" className="field-error" role="alert">
                  {errors.date}
                </p>
              )}
            </div>

            <div className="form-group">
              <label htmlFor="expense-category">Category</label>
              <select
                id="expense-category"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                aria-invalid={Boolean(errors.category)}
                aria-describedby={errors.category ? 'error-category' : undefined}
              >
                {CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
              {errors.category && (
                <p id="error-category" className="field-error" role="alert">
                  {errors.category}
                </p>
              )}
            </div>
          </div>

          <fieldset className="split-fieldset">
            <legend>Split type</legend>
            <div className="split-tabs">
              <label className="radio-pill">
                <input
                  type="radio"
                  name="splitType"
                  value="equal"
                  checked={splitType === 'equal'}
                  onChange={() => setSplitType('equal')}
                />
                <span>Equally</span>
              </label>
              <label className="radio-pill">
                <input
                  type="radio"
                  name="splitType"
                  value="exact"
                  checked={splitType === 'exact'}
                  onChange={() => setSplitType('exact')}
                />
                <span>Exact amounts (₹)</span>
              </label>
              <label className="radio-pill">
                <input
                  type="radio"
                  name="splitType"
                  value="percent"
                  checked={splitType === 'percent'}
                  onChange={() => setSplitType('percent')}
                />
                <span>Percentages (%)</span>
              </label>
            </div>

            {splitType === 'equal' && (
              <div className="split-members-list">
                {members.map((m) => (
                  <label key={m.id} className="checkbox-row">
                    <input
                      type="checkbox"
                      checked={equalMemberIds.includes(m.id)}
                      onChange={() => toggleEqualMember(m.id)}
                    />
                    <span>{m.name}</span>
                  </label>
                ))}
              </div>
            )}

            {splitType === 'exact' && (
              <div className="split-inputs-list">
                {members.map((m) => {
                  const inputId = `exact-${m.id}`;
                  return (
                    <div key={m.id} className="split-input-row">
                      <label htmlFor={inputId}>{m.name} (₹)</label>
                      <input
                        id={inputId}
                        type="text"
                        inputMode="decimal"
                        placeholder="0.00"
                        value={exactShares[m.id] ?? ''}
                        onChange={(e) =>
                          setExactShares((prev) => ({ ...prev, [m.id]: e.target.value }))
                        }
                      />
                    </div>
                  );
                })}
              </div>
            )}

            {splitType === 'percent' && (
              <div className="split-inputs-list">
                {members.map((m) => {
                  const inputId = `percent-${m.id}`;
                  return (
                    <div key={m.id} className="split-input-row">
                      <label htmlFor={inputId}>{m.name} (%)</label>
                      <input
                        id={inputId}
                        type="text"
                        inputMode="decimal"
                        placeholder="0"
                        value={percentShares[m.id] ?? ''}
                        onChange={(e) =>
                          setPercentShares((prev) => ({ ...prev, [m.id]: e.target.value }))
                        }
                      />
                    </div>
                  );
                })}
              </div>
            )}

            {liveSplitStatus && !errors.split && (
              <p className="split-helper">{liveSplitStatus}</p>
            )}

            {errors.split && (
              <p id="error-split" className="field-error" role="alert">
                {errors.split}
              </p>
            )}
          </fieldset>

          <div className="form-actions">
            <button type="submit" className="btn-primary">
              Save
            </button>
            <button
              type="button"
              className="btn-secondary"
              onClick={() => navigate('/')}
            >
              Cancel
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}