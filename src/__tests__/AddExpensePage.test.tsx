import '@testing-library/jest-dom/vitest';
import { describe, expect, it, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Provider } from 'react-redux';
import { configureStore } from '@reduxjs/toolkit';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import tripReducer from '../store/expensesSlice';
import { AddExpensePage } from '../pages/AddExpensePage';
import { ExpensesPage } from '../pages/ExpensesPage';

function renderWithProviders() {
  const store = configureStore({
    reducer: { trip: tripReducer },
  });

  return {
    store,
    ...render(
      <Provider store={store}>
        <MemoryRouter initialEntries={['/expenses/new']}>
          <Routes>
            <Route path="/" element={<ExpensesPage />} />
            <Route path="/expenses/new" element={<AddExpensePage />} />
          </Routes>
        </MemoryRouter>
      </Provider>
    ),
  };
}

describe('AddExpensePage', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it('shows validation errors for invalid input and does not save', async () => {
    const user = userEvent.setup();
    const { store } = renderWithProviders();
    const initialCount = store.getState().trip.expenses.length;

    await user.type(screen.getByLabelText(/^amount/i), '-50');
    await user.click(screen.getByRole('button', { name: /^save$/i }));

    expect(screen.getByText(/description is required/i)).toBeInTheDocument();
    expect(screen.getByText(/amount must be more than ₹0/i)).toBeInTheDocument();
    expect(store.getState().trip.expenses.length).toBe(initialCount);
  });

  it('shows remaining amount error when exact shares do not match total', async () => {
    const user = userEvent.setup();
    const { store } = renderWithProviders();
    const initialCount = store.getState().trip.expenses.length;

    await user.type(screen.getByLabelText(/description/i), 'Taxi');
    await user.type(screen.getByLabelText(/^amount/i), '100');
    await user.click(screen.getByLabelText(/exact amounts/i));
    await user.type(screen.getByLabelText(/aarav/i), '60');
    await user.click(screen.getByRole('button', { name: /^save$/i }));

    expect(screen.getByRole('alert')).toHaveTextContent(/₹40\.00 left to assign/i);
    expect(store.getState().trip.expenses.length).toBe(initialCount);
  });

  it('saves a valid expense and navigates to Expenses with a confirmation message', async () => {
    const user = userEvent.setup();
    const { store } = renderWithProviders();
    const initialCount = store.getState().trip.expenses.length;

    await user.type(screen.getByLabelText(/description/i), 'Kayaking session');
    await user.type(screen.getByLabelText(/^amount/i), '1500');
    await user.selectOptions(screen.getByLabelText(/category/i), 'Activities');
    await user.click(screen.getByRole('button', { name: /^save$/i }));

    expect(store.getState().trip.expenses.length).toBe(initialCount + 1);
    expect(await screen.findByText(/added "kayaking session"/i)).toBeInTheDocument();
    expect(screen.getByText('Kayaking session')).toBeInTheDocument();
  });
});