export type WalletType = 'cash' | 'bank' | 'ewallet' | 'savings' | 'other';

export type CategoryKind = 'income' | 'expense';

export type TransactionType = 'income' | 'expense' | 'opening';

export type SavingsEntryDirection = 'deposit' | 'withdraw';

export type BudgetHealthStatus = 'safe' | 'warning' | 'over';

export interface FinanceWalletRow {
  id: string;
  owner_id: string;
  name: string;
  wallet_type: WalletType;
  color: string;
  icon: string;
  sort_order: number;
  is_archived: boolean;
  created_at: string;
  updated_at: string;
}

export interface FinanceWalletWithBalance extends FinanceWalletRow {
  computed_balance: number;
  transaction_count: number;
}

export interface FinanceCategoryRow {
  id: string;
  owner_id: string;
  name: string;
  kind: CategoryKind;
  color: string;
  icon: string;
  sort_order: number;
  is_archived: boolean;
  created_at: string;
}

export interface FinanceTransactionRow {
  id: string;
  owner_id: string;
  wallet_id: string;
  category_id: string | null;
  transaction_type: TransactionType;
  amount: number;
  note: string;
  transaction_date: string;
  created_at: string;
  updated_at: string;
}

export interface FinanceTransferRow {
  id: string;
  owner_id: string;
  from_wallet_id: string;
  to_wallet_id: string;
  amount: number;
  note: string;
  transfer_date: string;
  created_at: string;
  updated_at: string;
}

export interface FinanceBudgetRow {
  id: string;
  owner_id: string;
  category_id: string;
  period_month: string; // YYYY-MM
  limit_amount: number;
  alert_threshold_pct: number;
  note: string;
  created_at: string;
  updated_at: string;
}

export interface FinanceBudgetWithProgress extends FinanceBudgetRow {
  category_name: string;
  category_color: string;
  category_icon: string;
  spent_amount: number;
  remaining_amount: number;
  usage_pct: number;
  status: BudgetHealthStatus;
}

export interface FinanceSavingsGoalRow {
  id: string;
  owner_id: string;
  wallet_id: string | null;
  name: string;
  target_amount: number;
  target_date: string | null;
  color: string;
  icon: string;
  note: string;
  is_archived: boolean;
  created_at: string;
  updated_at: string;
}

export interface FinanceSavingsEntryRow {
  id: string;
  owner_id: string;
  goal_id: string;
  transfer_id: string | null;
  direction: SavingsEntryDirection;
  amount: number;
  note: string;
  entry_date: string;
  created_at: string;
}

export interface FinanceSavingsGoalWithProgress extends FinanceSavingsGoalRow {
  wallet_name: string | null;
  wallet_color: string | null;
  saved_amount: number;
  remaining_amount: number;
  progress_pct: number;
  is_reached: boolean;
  days_remaining: number | null;
  suggested_monthly: number | null;
  recent_entries: FinanceSavingsEntryRow[];
}

export type FinanceActivityItem =
  | {
      entry_kind: 'transaction';
      id: string;
      transaction_type: TransactionType;
      amount: number;
      note: string;
      date: string;
      created_at: string;
      wallet_id: string;
      wallet_name: string;
      wallet_color: string;
      category_id: string | null;
      category_name: string;
      category_color: string;
      category_icon: string;
    }
  | {
      entry_kind: 'transfer';
      id: string;
      amount: number;
      note: string;
      date: string;
      created_at: string;
      from_wallet_id: string;
      from_wallet_name: string;
      to_wallet_id: string;
      to_wallet_name: string;
    };

export interface FinanceOverviewSnapshot {
  migrationRequired: boolean;
  planningMigrationRequired: boolean;
  currentMonthLabel: string;
  currentMonthKey: string; // YYYY-MM
  totalBalance: number;
  monthlyIncome: number;
  monthlyExpense: number;
  monthlyNet: number;
  wallets: FinanceWalletWithBalance[];
  categories: FinanceCategoryRow[];
  recentEntries: FinanceActivityItem[];
  budgetSummary: {
    totalLimit: number;
    totalSpent: number;
    count: number;
    overCount: number;
    warningCount: number;
    topBudgets: FinanceBudgetWithProgress[];
  };
  goalsSummary: {
    totalTarget: number;
    totalSaved: number;
    activeCount: number;
    reachedCount: number;
    topGoals: FinanceSavingsGoalWithProgress[];
  };
}

export interface FinanceTransactionsPageData {
  migrationRequired: boolean;
  selectedMonth: string; // YYYY-MM or 'all'
  selectedType: 'all' | 'expense' | 'income' | 'transfer';
  selectedWalletId: string; // UUID or 'all'
  searchQuery: string;
  filteredIncome: number;
  filteredExpense: number;
  filteredTransferTotal: number;
  entries: FinanceActivityItem[];
  wallets: FinanceWalletWithBalance[];
  categories: FinanceCategoryRow[];
}

export interface FinanceBudgetsPageData {
  migrationRequired: boolean;
  planningMigrationRequired: boolean;
  selectedMonth: string; // YYYY-MM
  selectedMonthLabel: string;
  previousMonth: string;
  hasPreviousMonthBudgets: boolean;
  totalBudgetLimit: number;
  totalBudgetSpent: number;
  totalMonthExpenseAllCategories: number;
  unbudgetedSpent: number;
  overBudgetCount: number;
  warningBudgetCount: number;
  budgets: FinanceBudgetWithProgress[];
  expenseCategories: FinanceCategoryRow[];
}

export interface FinanceGoalsPageData {
  migrationRequired: boolean;
  planningMigrationRequired: boolean;
  totalTargetAmount: number;
  totalSavedAmount: number;
  activeGoalsCount: number;
  reachedGoalsCount: number;
  goals: FinanceSavingsGoalWithProgress[];
  wallets: FinanceWalletWithBalance[];
}

export interface FinanceActionResult<T = undefined> {
  ok: boolean;
  error?: string;
  data?: T;
}
