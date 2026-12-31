import 'server-only';
import { connection } from 'next/server';
import { notFound } from 'next/navigation';
import type { SupabaseClient } from '@supabase/supabase-js';
import { requireAdmin } from '@/lib/auth/require-admin';
import {
  formatMonthLabel,
  getCurrentJakartaMonthKey,
  toBigIntAmount,
} from '@/lib/finance/format';
import type {
  FinanceActivityItem,
  FinanceCategoryRow,
  FinanceOverviewSnapshot,
  FinanceTransactionsPageData,
  FinanceWalletRow,
  FinanceWalletWithBalance,
  TransactionType,
} from '@/types/finance';

const DEFAULT_CATEGORIES_SEED: Array<{
  name: string;
  kind: 'income' | 'expense';
  color: string;
  icon: string;
  sort_order: number;
}> = [
  { name: 'Makan & Minum', kind: 'expense', color: '#D97706', icon: 'Utensils', sort_order: 1 },
  { name: 'Transportasi', kind: 'expense', color: '#2563EB', icon: 'Car', sort_order: 2 },
  { name: 'Belanja Harian', kind: 'expense', color: '#DB2777', icon: 'ShoppingBag', sort_order: 3 },
  { name: 'Tagihan & Kuota', kind: 'expense', color: '#7C3AED', icon: 'Zap', sort_order: 4 },
  { name: 'Kampus & Buku', kind: 'expense', color: '#0891B2', icon: 'GraduationCap', sort_order: 5 },
  { name: 'Kesehatan', kind: 'expense', color: '#DC2626', icon: 'HeartPulse', sort_order: 6 },
  { name: 'Pengeluaran Lain', kind: 'expense', color: '#57534E', icon: 'MoreHorizontal', sort_order: 7 },
  { name: 'Gaji & Uang Saku', kind: 'income', color: '#15803D', icon: 'Wallet', sort_order: 1 },
  { name: 'Proyek & Freelance', kind: 'income', color: '#2B5400', icon: 'Code2', sort_order: 2 },
  { name: 'Beasiswa & Hadiah', kind: 'income', color: '#0D9488', icon: 'Award', sort_order: 3 },
  { name: 'Pemasukan Lain', kind: 'income', color: '#4D7C0F', icon: 'PlusCircle', sort_order: 4 },
];

function isMissingFinanceTableError(err: { code?: string; message?: string } | null): boolean {
  if (!err) return false;
  if (err.code === '42P01' || err.code === 'PGRST205') return true;
  const msg = (err.message || '').toLowerCase();
  return msg.includes('could not find the table') || msg.includes('does not exist');
}

interface RawLedgerData {
  migrationRequired: boolean;
  wallets: FinanceWalletWithBalance[];
  categories: FinanceCategoryRow[];
  allEntries: FinanceActivityItem[];
  monthlyIncome: number;
  monthlyExpense: number;
  totalBalance: number;
  currentMonthKey: string;
}

/**
 * Strictly uses the user's cookie-backed session Supabase client via requireAdmin()
 * (NEVER service-role). Always dynamic via connection(), zero `use cache`, zero console logging.
 */
async function loadOwnerLedger(targetMonthKey?: string): Promise<RawLedgerData> {
  await connection();

  const auth = await requireAdmin();
  if (!auth.ok) {
    notFound();
  }

  const supabase: SupabaseClient = auth.supabase;
  const ownerId = auth.user.id;
  const currentMonthKey = targetMonthKey && /^\d{4}-\d{2}$/.test(targetMonthKey)
    ? targetMonthKey
    : getCurrentJakartaMonthKey();

  const [walletsRes, categoriesRes, txRes, transfersRes] = await Promise.all([
    supabase
      .from('finance_wallets')
      .select('id, owner_id, name, wallet_type, color, icon, sort_order, is_archived, created_at, updated_at')
      .eq('owner_id', ownerId)
      .order('is_archived', { ascending: true })
      .order('sort_order', { ascending: true })
      .order('created_at', { ascending: true }),
    supabase
      .from('finance_categories')
      .select('id, owner_id, name, kind, color, icon, sort_order, is_archived, created_at')
      .eq('owner_id', ownerId)
      .order('kind', { ascending: true })
      .order('sort_order', { ascending: true })
      .order('name', { ascending: true }),
    supabase
      .from('finance_transactions')
      .select('id, owner_id, wallet_id, category_id, transaction_type, amount, note, transaction_date, created_at, updated_at')
      .eq('owner_id', ownerId)
      .order('transaction_date', { ascending: false })
      .order('created_at', { ascending: false }),
    supabase
      .from('finance_transfers')
      .select('id, owner_id, from_wallet_id, to_wallet_id, amount, note, transfer_date, created_at, updated_at')
      .eq('owner_id', ownerId)
      .order('transfer_date', { ascending: false })
      .order('created_at', { ascending: false }),
  ]);

  if (
    isMissingFinanceTableError(walletsRes.error) ||
    isMissingFinanceTableError(categoriesRes.error) ||
    isMissingFinanceTableError(txRes.error) ||
    isMissingFinanceTableError(transfersRes.error)
  ) {
    return {
      migrationRequired: true,
      wallets: [],
      categories: [],
      allEntries: [],
      monthlyIncome: 0,
      monthlyExpense: 0,
      totalBalance: 0,
      currentMonthKey,
    };
  }

  const walletRows = (walletsRes.data || []) as FinanceWalletRow[];
  let categoryRows = (categoriesRes.data || []) as FinanceCategoryRow[];

  // Auto-seed default categories under the user's own session if empty
  if (categoryRows.length === 0 && !categoriesRes.error) {
    const seedPayload = DEFAULT_CATEGORIES_SEED.map((c) => ({
      owner_id: ownerId,
      ...c,
    }));
    const { data: insertedCats } = await supabase
      .from('finance_categories')
      .insert(seedPayload)
      .select('id, owner_id, name, kind, color, icon, sort_order, is_archived, created_at');
    if (Array.isArray(insertedCats) && insertedCats.length > 0) {
      categoryRows = insertedCats as FinanceCategoryRow[];
    }
  }

  const txRows = txRes.data || [];
  const transferRows = transfersRes.data || [];

  // Map lookups
  const walletMap = new Map<string, FinanceWalletRow>();
  const balanceMap = new Map<string, bigint>();
  const countMap = new Map<string, number>();

const ZERO = BigInt(0);

  for (const w of walletRows) {
    walletMap.set(w.id, w);
    balanceMap.set(w.id, ZERO);
    countMap.set(w.id, 0);
  }

  const categoryMap = new Map<string, FinanceCategoryRow>();
  for (const c of categoryRows) {
    categoryMap.set(c.id, c);
  }

  let monthlyIncomeBig = ZERO;
  let monthlyExpenseBig = ZERO;

  const activityEntries: FinanceActivityItem[] = [];

  // 1. Aggregate transactions (BigInt exact arithmetic)
  for (const row of txRows) {
    const amt = toBigIntAmount(row.amount);
    const txType = row.transaction_type as TransactionType;
    const wId = String(row.wallet_id);

    if (balanceMap.has(wId)) {
      const prev = balanceMap.get(wId) ?? ZERO;
      if (txType === 'income' || txType === 'opening') {
        balanceMap.set(wId, prev + amt);
      } else if (txType === 'expense') {
        balanceMap.set(wId, prev - amt);
      }
      countMap.set(wId, (countMap.get(wId) || 0) + 1);
    }

    const txDate = String(row.transaction_date || '');
    if (txDate.startsWith(currentMonthKey)) {
      if (txType === 'income') {
        monthlyIncomeBig += amt;
      } else if (txType === 'expense') {
        monthlyExpenseBig += amt;
      }
    }

    const wallet = walletMap.get(wId);
    const category = row.category_id ? categoryMap.get(String(row.category_id)) : undefined;

    activityEntries.push({
      entry_kind: 'transaction',
      id: String(row.id),
      transaction_type: txType,
      amount: Number(amt),
      note: String(row.note || ''),
      date: txDate,
      created_at: String(row.created_at || ''),
      wallet_id: wId,
      wallet_name: wallet?.name || 'Dompet',
      wallet_color: wallet?.color || '#2B5400',
      category_id: row.category_id ? String(row.category_id) : null,
      category_name:
        txType === 'opening'
          ? 'Saldo Awal'
          : category?.name || (txType === 'income' ? 'Pemasukan' : 'Pengeluaran'),
      category_color:
        txType === 'opening' ? '#0891B2' : category?.color || '#2B5400',
      category_icon:
        txType === 'opening' ? 'Landmark' : category?.icon || 'Tag',
    });
  }

  // 2. Aggregate transfers (never counted in monthlyIncomeBig or monthlyExpenseBig!)
  for (const tr of transferRows) {
    const amt = toBigIntAmount(tr.amount);
    const fromId = String(tr.from_wallet_id);
    const toId = String(tr.to_wallet_id);

    if (balanceMap.has(fromId)) {
      balanceMap.set(fromId, (balanceMap.get(fromId) ?? ZERO) - amt);
      countMap.set(fromId, (countMap.get(fromId) || 0) + 1);
    }
    if (balanceMap.has(toId)) {
      balanceMap.set(toId, (balanceMap.get(toId) ?? ZERO) + amt);
      countMap.set(toId, (countMap.get(toId) || 0) + 1);
    }

    const fromWallet = walletMap.get(fromId);
    const toWallet = walletMap.get(toId);

    activityEntries.push({
      entry_kind: 'transfer',
      id: String(tr.id),
      amount: Number(amt),
      note: String(tr.note || ''),
      date: String(tr.transfer_date || ''),
      created_at: String(tr.created_at || ''),
      from_wallet_id: fromId,
      from_wallet_name: fromWallet?.name || 'Dompet Asal',
      to_wallet_id: toId,
      to_wallet_name: toWallet?.name || 'Dompet Tujuan',
    });
  }

  // Sort combined activity feed newest first
  activityEntries.sort((a, b) => {
    if (a.date !== b.date) return b.date.localeCompare(a.date);
    return b.created_at.localeCompare(a.created_at);
  });

  let totalActiveBalanceBig = ZERO;
  const walletsWithBalance: FinanceWalletWithBalance[] = walletRows.map((w) => {
    const bal = balanceMap.get(w.id) ?? ZERO;
    if (!w.is_archived) {
      totalActiveBalanceBig += bal;
    }
    return {
      ...w,
      computed_balance: Number(bal),
      transaction_count: countMap.get(w.id) || 0,
    };
  });

  return {
    migrationRequired: false,
    wallets: walletsWithBalance,
    categories: categoryRows,
    allEntries: activityEntries,
    monthlyIncome: Number(monthlyIncomeBig),
    monthlyExpense: Number(monthlyExpenseBig),
    totalBalance: Number(totalActiveBalanceBig),
    currentMonthKey,
  };
}

export async function getFinanceOverviewData(): Promise<FinanceOverviewSnapshot> {
  await connection();
  const monthKey = getCurrentJakartaMonthKey();
  const ledger = await loadOwnerLedger(monthKey);

  return {
    migrationRequired: ledger.migrationRequired,
    currentMonthLabel: formatMonthLabel(monthKey),
    currentMonthKey: monthKey,
    totalBalance: ledger.totalBalance,
    monthlyIncome: ledger.monthlyIncome,
    monthlyExpense: ledger.monthlyExpense,
    monthlyNet: ledger.monthlyIncome - ledger.monthlyExpense,
    wallets: ledger.wallets,
    categories: ledger.categories,
    recentEntries: ledger.allEntries.slice(0, 10),
  };
}

export async function getFinanceWalletsData(): Promise<{
  migrationRequired: boolean;
  totalBalance: number;
  wallets: FinanceWalletWithBalance[];
}> {
  await connection();
  const ledger = await loadOwnerLedger();
  return {
    migrationRequired: ledger.migrationRequired,
    totalBalance: ledger.totalBalance,
    wallets: ledger.wallets,
  };
}

export async function getFinanceTransactionsPageData(filters?: {
  month?: string;
  type?: string;
  wallet?: string;
  q?: string;
}): Promise<FinanceTransactionsPageData> {
  await connection();
  const rawMonth = filters?.month?.trim();
  const selectedMonth =
    rawMonth === 'all'
      ? 'all'
      : rawMonth && /^\d{4}-\d{2}$/.test(rawMonth)
      ? rawMonth
      : getCurrentJakartaMonthKey();

  const rawType = filters?.type?.trim();
  const selectedType: 'all' | 'expense' | 'income' | 'transfer' =
    rawType === 'expense' || rawType === 'income' || rawType === 'transfer'
      ? rawType
      : 'all';

  const rawWallet = filters?.wallet?.trim() || 'all';
  const searchQuery = (filters?.q || '').trim().slice(0, 100);
  const needle = searchQuery.toLowerCase();

  const ledger = await loadOwnerLedger();
  const validWalletIds = new Set(ledger.wallets.map((w) => w.id));
  const selectedWalletId = validWalletIds.has(rawWallet) ? rawWallet : 'all';

  let filteredIncomeBig = BigInt(0);
  let filteredExpenseBig = BigInt(0);
  let filteredTransferBig = BigInt(0);

  const filtered = ledger.allEntries.filter((entry) => {
    if (selectedMonth !== 'all' && !entry.date.startsWith(selectedMonth)) {
      return false;
    }

    if (selectedType !== 'all') {
      if (selectedType === 'transfer' && entry.entry_kind !== 'transfer') return false;
      if (selectedType === 'income') {
        if (entry.entry_kind !== 'transaction' || entry.transaction_type !== 'income') return false;
      }
      if (selectedType === 'expense') {
        if (entry.entry_kind !== 'transaction' || entry.transaction_type !== 'expense') return false;
      }
    }

    if (selectedWalletId !== 'all') {
      if (entry.entry_kind === 'transaction' && entry.wallet_id !== selectedWalletId) {
        return false;
      }
      if (
        entry.entry_kind === 'transfer' &&
        entry.from_wallet_id !== selectedWalletId &&
        entry.to_wallet_id !== selectedWalletId
      ) {
        return false;
      }
    }

    if (needle) {
      if (entry.entry_kind === 'transaction') {
        const hay = `${entry.category_name} ${entry.wallet_name} ${entry.note}`.toLowerCase();
        if (!hay.includes(needle)) return false;
      } else {
        const hay = `${entry.from_wallet_name} ${entry.to_wallet_name} ${entry.note} transfer`.toLowerCase();
        if (!hay.includes(needle)) return false;
      }
    }

    if (entry.entry_kind === 'transaction') {
      if (entry.transaction_type === 'income') {
        filteredIncomeBig += BigInt(entry.amount);
      } else if (entry.transaction_type === 'expense') {
        filteredExpenseBig += BigInt(entry.amount);
      }
    } else {
      filteredTransferBig += BigInt(entry.amount);
    }

    return true;
  });

  return {
    migrationRequired: ledger.migrationRequired,
    selectedMonth,
    selectedType,
    selectedWalletId,
    searchQuery,
    filteredIncome: Number(filteredIncomeBig),
    filteredExpense: Number(filteredExpenseBig),
    filteredTransferTotal: Number(filteredTransferBig),
    entries: filtered,
    wallets: ledger.wallets,
    categories: ledger.categories,
  };
}

