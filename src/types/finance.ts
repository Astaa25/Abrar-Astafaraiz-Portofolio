export type WalletType = 'cash' | 'bank' | 'ewallet' | 'savings' | 'other';

export type CategoryKind = 'income' | 'expense';

export type TransactionType = 'income' | 'expense' | 'opening';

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
  currentMonthLabel: string;
  currentMonthKey: string; // YYYY-MM
  totalBalance: number;
  monthlyIncome: number;
  monthlyExpense: number;
  monthlyNet: number;
  wallets: FinanceWalletWithBalance[];
  categories: FinanceCategoryRow[];
  recentEntries: FinanceActivityItem[];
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

export interface FinanceActionResult<T = undefined> {
  ok: boolean;
  error?: string;
  data?: T;
}

