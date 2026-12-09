export interface ExpenseItem {
  id: string;
  amount: number;
  category: string;
  description?: string | null;
  userName: string;
  date: string;
  source: string;
}

export interface CategoryTotal {
  name: string;
  total: number;
  count: number;
  percentage: number;
  color: string;
  emoji: string;
}

export interface SpenderTotal {
  userName: string;
  total: number;
  count: number;
  percentage: number;
}

export interface Settlement {
  p1Name: string;
  p1Amount: number;
  p2Name: string;
  p2Amount: number;
  difference: number;
  settleAmount: number;
  debtor: string | null;
  creditor: string | null;
}

export interface Summary {
  totalAmount: number;
  totalCount: number;
  averageDaily: number;
  daysCounted: number;
  averageMonthly: number;
  monthsCounted: number;
  availableYears: number[];
  categoryBreakdown: CategoryTotal[];
  spenderBreakdown: SpenderTotal[];
  settlement: Settlement;
  timeSeries: any[];
}
