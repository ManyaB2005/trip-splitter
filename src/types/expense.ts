export const CATEGORIES = [
  'Food',
  'Travel',
  'Stay',
  'Activities',
  'Other',
] as const;

export type Category = (typeof CATEGORIES)[number];

export interface Member {
  id: string;
  name: string;
}

export type Split =
  | { type: 'equal'; memberIds: string[] }
  | { type: 'exact'; shares: Record<string, number> }
  | { type: 'percent'; shares: Record<string, number> };

export interface Expense {
  id: string;
  description: string;
  amount: number; // Stored in integer paise (e.g., ₹1,250.50 -> 125050)
  paidBy: string; // Member ID
  date: string;   // YYYY-MM-DD
  category: Category;
  split: Split;
}

export interface TripData {
  members: Member[];
  expenses: Expense[];
}

export interface MemberBalance {
  memberId: string;
  name: string;
  netPaise: number; // Positive = gets back, Negative = owes, 0 = settled up
}