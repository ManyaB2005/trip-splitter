import rawSampleData from '../data/sample-data.json';
import { CATEGORIES, type Category, type Expense, type Member, type Split, type TripData } from '../types/expense';

const STORAGE_KEY = 'trip_splitter_data_v1';

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isCategory(value: unknown): value is Category {
  return typeof value === 'string' && (CATEGORIES as readonly string[]).includes(value);
}

function isMember(value: unknown): value is Member {
  return isRecord(value) && typeof value.id === 'string' && typeof value.name === 'string';
}

function isNumberRecord(value: unknown): value is Record<string, number> {
  if (!isRecord(value)) return false;
  return Object.values(value).every((v) => typeof v === 'number' && Number.isFinite(v));
}

function isSplit(value: unknown): value is Split {
  if (!isRecord(value) || typeof value.type !== 'string') return false;
  if (value.type === 'equal') {
    return Array.isArray(value.memberIds) && value.memberIds.every((id) => typeof id === 'string');
  }
  if (value.type === 'exact' || value.type === 'percent') {
    return isNumberRecord(value.shares);
  }
  return false;
}

function isExpense(value: unknown): value is Expense {
  return (
    isRecord(value) &&
    typeof value.id === 'string' &&
    typeof value.description === 'string' &&
    typeof value.amount === 'number' &&
    Number.isInteger(value.amount) &&
    typeof value.paidBy === 'string' &&
    typeof value.date === 'string' &&
    isCategory(value.category) &&
    isSplit(value.split)
  );
}

export function isValidTripData(value: unknown): value is TripData {
  return (
    isRecord(value) &&
    Array.isArray(value.members) &&
    value.members.every(isMember) &&
    Array.isArray(value.expenses) &&
    value.expenses.every(isExpense)
  );
}

export function getSampleTripData(): TripData {
  if (isValidTripData(rawSampleData)) {
    return {
      members: [...rawSampleData.members],
      expenses: [...rawSampleData.expenses],
    };
  }
  return { members: [], expenses: [] };
}

export function loadTripData(): TripData {
  try {
    const serialized = window.localStorage.getItem(STORAGE_KEY);
    if (!serialized) {
      return getSampleTripData();
    }
    const parsed: unknown = JSON.parse(serialized);
    if (!isValidTripData(parsed)) {
      return getSampleTripData();
    }
    return parsed;
  } catch {
    return getSampleTripData();
  }
}

export function saveTripData(data: TripData): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    // Ignore storage quota or private-mode errors gracefully
  }
}