import type { Expense, Member } from '../types/expense';

/**
 * Calculates each member's share in integer paise for a single expense.
 * Guarantees sum(shares) === expense.amount (never loses or invents a paisa).
 *
 * Remainder rules:
 * - Equal split: leftovers (+1 paisa each) go to the first selected members in `members` array order.
 * - Percent split: Largest Remainder Method (Hamilton method), tie-broken by `members` array order.
 */
export function computeExpenseShares(
  expense: Pick<Expense, 'amount' | 'split'>,
  members: readonly Member[]
): Record<string, number> {
  const shares: Record<string, number> = {};
  for (const m of members) {
    shares[m.id] = 0;
  }

  const { amount, split } = expense;

  if (split.type === 'equal') {
    const selectedIds = new Set(split.memberIds);
    const orderedSelected = members.filter((m) => selectedIds.has(m.id));
    const count = orderedSelected.length;
    if (count === 0) return shares;

    const baseShare = Math.floor(amount / count);
    const remainder = amount % count;

    orderedSelected.forEach((member, idx) => {
      shares[member.id] = baseShare + (idx < remainder ? 1 : 0);
    });
    return shares;
  }

  if (split.type === 'exact') {
    for (const member of members) {
      const exactAmount = split.shares[member.id];
      if (typeof exactAmount === 'number') {
        shares[member.id] = exactAmount;
      }
    }
    return shares;
  }

  // Percent split: compute integer basis points (pct * 100) to avoid float inaccuracy
  const entries = members
    .filter((m) => (split.shares[m.id] ?? 0) > 0)
    .map((m) => {
      const pct = split.shares[m.id] ?? 0;
      const basisPoints = Math.round(pct * 100); // e.g. 33.34% -> 3334
      const exactNumerator = amount * basisPoints;
      const floored = Math.floor(exactNumerator / 10000);
      const remainderNumerator = exactNumerator % 10000;
      return {
        memberId: m.id,
        floored,
        remainderNumerator,
      };
    });

  let allocated = 0;
  for (const entry of entries) {
    shares[entry.memberId] = entry.floored;
    allocated += entry.floored;
  }

  const leftoverPaise = amount - allocated;
  const byLargestRemainder = [...entries].sort(
    (a, b) => b.remainderNumerator - a.remainderNumerator
  );

  for (let i = 0; i < leftoverPaise && i < byLargestRemainder.length; i++) {
    const target = byLargestRemainder[i];
    if (target) {
      shares[target.memberId] = (shares[target.memberId] ?? 0) + 1;
    }
  }

  return shares;
}