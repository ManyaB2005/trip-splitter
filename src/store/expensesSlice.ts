import { createSlice, type PayloadAction } from '@reduxjs/toolkit';
import type { Expense, TripData } from '../types/expense';
import { loadTripData } from '../utils/storage';

const initialState: TripData = loadTripData();

const expensesSlice = createSlice({
  name: 'trip',
  initialState,
  reducers: {
    addExpense(state, action: PayloadAction<Expense>) {
      state.expenses.push(action.payload);
    },
    deleteExpense(state, action: PayloadAction<string>) {
      state.expenses = state.expenses.filter((exp) => exp.id !== action.payload);
    },
  },
});

export const { addExpense, deleteExpense } = expensesSlice.actions;
export default expensesSlice.reducer;