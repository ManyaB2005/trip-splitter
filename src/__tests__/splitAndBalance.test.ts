import { describe, expect, it } from 'vitest';
import { computeExpenseShares } from '../utils/split';
import { calculateMemberBalances } from '../utils/balances';
import { formatPaiseToINR, parseRupeesToPaise } from '../utils/money';
import { getSampleTripData } from '../utils/storage';
import type { Member } from '../types/expense';

const testMembers: Member[] = [
  { id: 'm1', name: 'Aarav' },
  { id: 'm2', name: 'Diya' },
  { id: 'm3', name: 'Kabir' },
  { id: 'm4', name: 'Meera' },
];

describe('money helpers', () => {
  it('parses valid rupee strings to integer paise and formats INR', () => {
    expect(parseRupeesToPaise('1250.50')).toBe(125050);
    expect(parseRupeesToPaise('100')).toBe(10000);
    expect(parseRupeesToPaise('-5')).toBe(-500);
    expect(parseRupeesToPaise('10.123')).toBeNull();
    expect(formatPaiseToINR(10000000)).toBe('₹1,00,000.00');
  });
});

describe('computeExpenseShares & calculateMemberBalances', () => {
  it('splits ₹100 equally between 3 people as ₹33.34 + ₹33.33 + ₹33.33', () => {
    const shares = computeExpenseShares(
      {
        amount: 10000,
        split: { type: 'equal', memberIds: ['m1', 'm2', 'm3'] },
      },
      testMembers
    );

    expect(shares.m1).toBe(3334);
    expect(shares.m2).toBe(3333);
    expect(shares.m3).toBe(3333);
    expect(shares.m4).toBe(0);
    expect((shares.m1 ?? 0) + (shares.m2 ?? 0) + (shares.m3 ?? 0)).toBe(10000);
  });

  it('splits percentage remainders without losing or inventing a paisa', () => {
    const shares = computeExpenseShares(
      {
        amount: 149999,
        split: { type: 'percent', shares: { m1: 33.33, m2: 33.33, m3: 33.34 } },
      },
      testMembers
    );

    expect((shares.m1 ?? 0) + (shares.m2 ?? 0) + (shares.m3 ?? 0)).toBe(149999);
  });

  it('handles payer not in the split and ensures all balances sum to ₹0', () => {
    const balances = calculateMemberBalances(testMembers, [
      {
        id: 'e1',
        description: 'Groceries for others',
        amount: 10000,
        paidBy: 'm4',
        date: '2026-03-14',
        category: 'Food',
        split: { type: 'equal', memberIds: ['m1', 'm2', 'm3'] },
      },
    ]);

    const byId = Object.fromEntries(balances.map((b) => [b.memberId, b.netPaise]));
    expect(byId.m4).toBe(10000);
    expect(byId.m1).toBe(-3334);
    expect(byId.m2).toBe(-3333);
    expect(byId.m3).toBe(-3333);

    const totalNet = balances.reduce((sum, b) => sum + b.netPaise, 0);
    expect(totalNet).toBe(0);
  });

  it('computes exact zero-sum balances across the entire sample dataset', () => {
    const sample = getSampleTripData();
    const balances = calculateMemberBalances(sample.members, sample.expenses);
    const totalNet = balances.reduce((sum, b) => sum + b.netPaise, 0);
    expect(totalNet).toBe(0);
  });
});