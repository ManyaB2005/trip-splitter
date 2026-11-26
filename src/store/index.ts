import { configureStore } from '@reduxjs/toolkit';
import tripReducer from './expensesSlice';
import { saveTripData } from '../utils/storage';

export const store = configureStore({
  reducer: {
    trip: tripReducer,
  },
});

store.subscribe(() => {
  saveTripData(store.getState().trip);
});

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;