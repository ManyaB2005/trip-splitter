import { CATEGORIES, type Category, type Member, type Split } from '../types/expense';
import { formatPaiseToINR, parseRupeesToPaise } from './money';

export type SplitType = 'equal' | 'exact' | 'percent';

export interface ExpenseFormValues {
  description: string;
  amount: string;
  paidBy: string;
  date: string;
  category: string;
  splitType: SplitType;
  equalMemberIds: string[];
  exactShares: Record<string, string>;
  percentShares: Record<string, string>;
}

export interface ExpenseFormErrors {
  description?: string;
  amount?: string;
  paidBy?: string;
  date?: string;
  category?: string;
  split?: string;
}

export interface ValidatedExpenseInput {
  description: string;
  amount: number;
  paidBy: string;
  date: string;
  category: Category;
  split: Split;
}

const MAX_AMOUNT_PAISE = 100_000_000; // ₹10,00,000.00
const PERCENT_REGEX = /^-?\d+(\.\d{1,2})?$/;

function isCategory(value: string): value is Category {
  return (CATEGORIES as readonly string[]).includes(value);
}

export function getTodayDateString(now: Date = new Date()): string {
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function validateExpenseForm(
  values: ExpenseFormValues,
  members: readonly Member[],
  today: string = getTodayDateString()
): { errors: ExpenseFormErrors; data: ValidatedExpenseInput | null } {
  const errors: ExpenseFormErrors = {};

  // Description: required, <= 60 chars
  const description = values.description.trim();
  if (!description) {
    errors.description = 'Description is required';
  } else if (description.length > 60) {
    errors.description = 'Description must be at most 60 characters';
  }

  // Amount: required, > ₹0 and <= ₹10,00,000, max 2 decimals
  const amountPaise = parseRupeesToPaise(values.amount);
  if (!values.amount.trim()) {
    errors.amount = 'Amount is required';
  } else if (amountPaise === null) {
    errors.amount = 'Amount must be a valid number with up to 2 decimals';
  } else if (amountPaise <= 0) {
    errors.amount = 'Amount must be more than ₹0';
  } else if (amountPaise > MAX_AMOUNT_PAISE) {
    errors.amount = 'Amount must be at most ₹10,00,000';
  }

  // Paid by: required
  const validMemberIds = new Set(members.map((m) => m.id));
  if (!values.paidBy || !validMemberIds.has(values.paidBy)) {
    errors.paidBy = 'Paid by is required';
  }

  // Date: required, not in the future
  if (!values.date) {
    errors.date = 'Date is required';
  } else if (values.date > today) {
    errors.date = 'Date cannot be in the future';
  }

  // Category: required
  if (!values.category || !isCategory(values.category)) {
    errors.category = 'Category is required';
  }

  // Split validation
  let split: Split | null = null;

  if (values.splitType === 'equal') {
    const selected = values.equalMemberIds.filter((id) => validMemberIds.has(id));
    if (selected.length === 0) {
      errors.split = 'Select at least one member';
    } else {
      split = { type: 'equal', memberIds: selected };
    }
  } else if (values.splitType === 'exact') {
    const parsedShares: Record<string, number> = {};
    let totalAssigned = 0;
    let invalidExact = false;

    for (const member of members) {
      const raw = (values.exactShares[member.id] ?? '').trim();
      const paise = raw === '' ? 0 : parseRupeesToPaise(raw);
      if (paise === null || paise < 0) {
        invalidExact = true;
        break;
      }
      if (paise > 0) {
        parsedShares[member.id] = paise;
      }
      totalAssigned += paise;
    }

    if (invalidExact) {
      errors.split = 'Each exact amount must be ₹0 or more with up to 2 decimals';
    } else if (amountPaise !== null && amountPaise > 0 && totalAssigned !== amountPaise) {
      const diff = amountPaise - totalAssigned;
      errors.split =
        diff > 0
          ? `${formatPaiseToINR(diff)} left to assign`
          : `${formatPaiseToINR(Math.abs(diff))} over`;
    } else if (amountPaise !== null && amountPaise > 0) {
      split = { type: 'exact', shares: parsedShares };
    }
  } else {
    const parsedShares: Record<string, number> = {};
    let totalBps = 0;
    let invalidPct = false;

    for (const member of members) {
      const raw = (values.percentShares[member.id] ?? '').trim();
      if (raw === '') continue;

      if (!PERCENT_REGEX.test(raw)) {
        invalidPct = true;
        break;
      }
      const [whole = '0', dec = ''] = raw.split('.');
      const bps = Number(whole) * 100 + Number(dec.padEnd(2, '0'));
      if (bps < 0 || bps > 10000) {
        invalidPct = true;
        break;
      }
      if (bps > 0) {
        parsedShares[member.id] = bps / 100;
      }
      totalBps += bps;
    }

    if (invalidPct) {
      errors.split = 'Each percentage must be between 0 and 100 with up to 2 decimals';
    } else if (totalBps !== 10000) {
      const diff = Math.abs(10000 - totalBps) / 100;
      errors.split =
        totalBps < 10000
          ? `${diff.toFixed(2)}% left to assign`
          : `${diff.toFixed(2)}% over`;
    } else {
      split = { type: 'percent', shares: parsedShares };
    }
  }

  if (
    Object.keys(errors).length > 0 ||
    amountPaise === null ||
    !isCategory(values.category) ||
    split === null
  ) {
    return { errors, data: null };
  }

  return {
    errors: {},
    data: {
      description,
      amount: amountPaise,
      paidBy: values.paidBy,
      date: values.date,
      category: values.category,
      split,
    },
  };
}