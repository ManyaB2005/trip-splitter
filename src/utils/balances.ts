import type { Expense, Member, MemberBalance } from '../types/expense';
import { computeExpenseShares } from './split';

/**
 * Computes net balance for every member:
 * netPaise = total paid - total share of expenses they are part of.
 * Positive = gets back, Negative = owes, Zero = settled up.
 * Invariant: sum of all netPaise === 0.
 */
export function calculateMemberBalances(
  members: readonly Member[],
  expenses: readonly Expense[]
): MemberBalance[] {
  const netMap: Record<string, number> = {};
  for (const m of members) {
    netMap[m.id] = 0;
  }

  for (const expense of expenses) {
    if (typeof netMap[expense.paidBy] === 'number') {
      netMap[expense.paidBy] = (netMap[expense.paidBy] ?? 0) + expense.amount;
    }

    const shares = computeExpenseShares(expense, members);
    for (const member of members) {
      const share = shares[member.id] ?? 0;
      netMap[member.id] = (netMap[member.id] ?? 0) - share;
    }
  }

  return members.map((member) => ({
    memberId: member.id,
    name: member.name,
    netPaise: netMap[member.id] ?? 0,
  }));
}