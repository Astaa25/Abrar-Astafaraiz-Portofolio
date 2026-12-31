import 'server-only';
import { connection } from 'next/server';
import { notFound } from 'next/navigation';
import type { SupabaseClient } from '@supabase/supabase-js';
import { requireAdmin } from '@/lib/auth/require-admin';
import {
  computeGoalTimeline,
  formatMonthLabel,
  getCurrentJakartaMonthKey,
  getJakartaTodayISO,
  getPreviousMonthKey,
  toBigIntAmount,
} from '@/lib/finance/format';
import type {
  BudgetHealthStatus,
  FinanceActivityItem,
  FinanceBudgetsPageData,
  FinanceBudgetWithProgress,
  FinanceCategoryRow,
  FinanceGoalsPageData,
  FinanceOverviewSnapshot,
  FinanceSavingsEntryRow,
  FinanceSavingsGoalWithProgress,
  FinanceTransactionsPageData,
  FinanceWalletRow,
  FinanceWalletWithBalance,
  SavingsEntryDirection,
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

interface RawTransactionLite {
  category_id: string | null;
  transaction_type: TransactionType;
  amountBig: bigint;
  transaction_date: string;
}

interface RawLedgerData {
  supabase: SupabaseClient;
  ownerId: string;
  migrationRequired: boolean;
  wallets: FinanceWalletWithBalance[];
  categories: FinanceCategoryRow[];
  allEntries: FinanceActivityItem[];
  rawTransactions: RawTransactionLite[];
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
  const currentMonthKey =
    targetMonthKey && /^\d{4}-\d{2}$/.test(targetMonthKey)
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
      supabase,
      ownerId,
      migrationRequired: true,
      wallets: [],
      categories: [],
      allEntries: [],
      rawTransactions: [],
      monthlyIncome: 0,
      monthlyExpense: 0,
      totalBalance: 0,
      currentMonthKey,
    };
  }

  const walletRows = (walletsRes.data || []) as FinanceWalletRow[];
  let categoryRows = (categoriesRes.data || []) as FinanceCategoryRow[];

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
  const rawTransactions: RawTransactionLite[] = [];

  for (const row of txRows) {
    const amt = toBigIntAmount(row.amount);
    const txType = row.transaction_type as TransactionType;
    const wId = String(row.wallet_id);
    const txDate = String(row.transaction_date || '');
    const catId = row.category_id ? String(row.category_id) : null;

    rawTransactions.push({
      category_id: catId,
      transaction_type: txType,
      amountBig: amt,
      transaction_date: txDate,
    });

    if (balanceMap.has(wId)) {
      const prev = balanceMap.get(wId) ?? ZERO;
      if (txType === 'income' || txType === 'opening') {
        balanceMap.set(wId, prev + amt);
      } else if (txType === 'expense') {
        balanceMap.set(wId, prev - amt);
      }
      countMap.set(wId, (countMap.get(wId) || 0) + 1);
    }

    if (txDate.startsWith(currentMonthKey)) {
      if (txType === 'income') {
        monthlyIncomeBig += amt;
      } else if (txType === 'expense') {
        monthlyExpenseBig += amt;
      }
    }

    const wallet = walletMap.get(wId);
    const category = catId ? categoryMap.get(catId) : undefined;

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
      category_id: catId,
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
    supabase,
    ownerId,
    migrationRequired: false,
    wallets: walletsWithBalance,
    categories: categoryRows,
    allEntries: activityEntries,
    rawTransactions,
    monthlyIncome: Number(monthlyIncomeBig),
    monthlyExpense: Number(monthlyExpenseBig),
    totalBalance: Number(totalActiveBalanceBig),
    currentMonthKey,
  };
}

/**
 * Computes monthly category budgets and savings goal progress strictly from transactions & savings entries.
 */
async function loadPlanningSnapshot(
  ledger: RawLedgerData,
  periodMonth: string,
  todayISO: string
): Promise<{
  planningMigrationRequired: boolean;
  budgets: FinanceBudgetWithProgress[];
  hasPreviousMonthBudgets: boolean;
  totalBudgetLimit: number;
  totalBudgetSpent: number;
  totalMonthExpenseAllCategories: number;
  overBudgetCount: number;
  warningBudgetCount: number;
  goals: FinanceSavingsGoalWithProgress[];
  totalTargetAmount: number;
  totalSavedAmount: number;
  activeGoalsCount: number;
  reachedGoalsCount: number;
}> {
  const ZERO = BigInt(0);
  if (ledger.migrationRequired) {
    return {
      planningMigrationRequired: true,
      budgets: [],
      hasPreviousMonthBudgets: false,
      totalBudgetLimit: 0,
      totalBudgetSpent: 0,
      totalMonthExpenseAllCategories: 0,
      overBudgetCount: 0,
      warningBudgetCount: 0,
      goals: [],
      totalTargetAmount: 0,
      totalSavedAmount: 0,
      activeGoalsCount: 0,
      reachedGoalsCount: 0,
    };
  }

  const prevMonth = getPreviousMonthKey(periodMonth);

  const [budgetsRes, prevBudgetsRes, goalsRes, goalEntriesRes] = await Promise.all([
    ledger.supabase
      .from('finance_budgets')
      .select('id, owner_id, category_id, period_month, limit_amount, alert_threshold_pct, note, created_at, updated_at')
      .eq('owner_id', ledger.ownerId)
      .eq('period_month', periodMonth),
    ledger.supabase
      .from('finance_budgets')
      .select('id', { count: 'exact', head: true })
      .eq('owner_id', ledger.ownerId)
      .eq('period_month', prevMonth),
    ledger.supabase
      .from('finance_savings_goals')
      .select('id, owner_id, wallet_id, name, target_amount, target_date, color, icon, note, is_archived, created_at, updated_at')
      .eq('owner_id', ledger.ownerId)
      .order('is_archived', { ascending: true })
      .order('created_at', { ascending: false }),
    ledger.supabase
      .from('finance_savings_entries')
      .select('id, owner_id, goal_id, transfer_id, direction, amount, note, entry_date, created_at')
      .eq('owner_id', ledger.ownerId)
      .order('entry_date', { ascending: false })
      .order('created_at', { ascending: false }),
  ]);

  if (
    isMissingFinanceTableError(budgetsRes.error) ||
    isMissingFinanceTableError(goalsRes.error) ||
    isMissingFinanceTableError(goalEntriesRes.error)
  ) {
    return {
      planningMigrationRequired: true,
      budgets: [],
      hasPreviousMonthBudgets: false,
      totalBudgetLimit: 0,
      totalBudgetSpent: 0,
      totalMonthExpenseAllCategories: 0,
      overBudgetCount: 0,
      warningBudgetCount: 0,
      goals: [],
      totalTargetAmount: 0,
      totalSavedAmount: 0,
      activeGoalsCount: 0,
      reachedGoalsCount: 0,
    };
  }

  // 1. Aggregate expense transactions for `periodMonth` by category_id
  const spentByCat = new Map<string, bigint>();
  let totalMonthExpenseAllBig = ZERO;

  for (const tx of ledger.rawTransactions) {
    if (tx.transaction_type === 'expense' && tx.transaction_date.startsWith(periodMonth)) {
      totalMonthExpenseAllBig += tx.amountBig;
      if (tx.category_id) {
        spentByCat.set(tx.category_id, (spentByCat.get(tx.category_id) ?? ZERO) + tx.amountBig);
      }
    }
  }

  const categoryMap = new Map<string, FinanceCategoryRow>();
  for (const c of ledger.categories) {
    categoryMap.set(c.id, c);
  }

  let totalBudgetLimitBig = ZERO;
  let totalBudgetSpentBig = ZERO;
  let overBudgetCount = 0;
  let warningBudgetCount = 0;

  const budgets: FinanceBudgetWithProgress[] = (budgetsRes.data || []).map((row) => {
    const limitBig = toBigIntAmount(row.limit_amount);
    const catId = String(row.category_id);
    const spentBig = spentByCat.get(catId) ?? ZERO;
    const cat = categoryMap.get(catId);

    totalBudgetLimitBig += limitBig;
    totalBudgetSpentBig += spentBig;

    const limitNum = Number(limitBig);
    const spentNum = Number(spentBig);
    const threshold = Number(row.alert_threshold_pct ?? 80);
    const usagePct = limitNum > 0 ? Math.round((spentNum / limitNum) * 100) : 0;

    let status: BudgetHealthStatus = 'safe';
    if (spentBig > limitBig) {
      status = 'over';
      overBudgetCount += 1;
    } else if (usagePct >= threshold) {
      status = 'warning';
      warningBudgetCount += 1;
    }

    return {
      id: String(row.id),
      owner_id: String(row.owner_id),
      category_id: catId,
      period_month: String(row.period_month),
      limit_amount: limitNum,
      alert_threshold_pct: threshold,
      note: String(row.note || ''),
      created_at: String(row.created_at || ''),
      updated_at: String(row.updated_at || ''),
      category_name: cat?.name || 'Kategori',
      category_color: cat?.color || '#2B5400',
      category_icon: cat?.icon || 'Tag',
      spent_amount: spentNum,
      remaining_amount: Number(limitBig - spentBig),
      usage_pct: usagePct,
      status,
    };
  });

  // Sort budgets: highest usage percentage first so critical budgets appear at top
  budgets.sort((a, b) => b.usage_pct - a.usage_pct || b.limit_amount - a.limit_amount);

  // 2. Aggregate savings goal balances strictly from finance_savings_entries
  const savedByGoal = new Map<string, bigint>();
  const entriesByGoal = new Map<string, FinanceSavingsEntryRow[]>();

  for (const er of goalEntriesRes.data || []) {
    const gId = String(er.goal_id);
    const amtBig = toBigIntAmount(er.amount);
    const dir = er.direction as SavingsEntryDirection;
    const current = savedByGoal.get(gId) ?? ZERO;
    savedByGoal.set(gId, dir === 'deposit' ? current + amtBig : current - amtBig);

    const list = entriesByGoal.get(gId) || [];
    if (list.length < 15) {
      list.push({
        id: String(er.id),
        owner_id: String(er.owner_id),
        goal_id: gId,
        transfer_id: er.transfer_id ? String(er.transfer_id) : null,
        direction: dir,
        amount: Number(amtBig),
        note: String(er.note || ''),
        entry_date: String(er.entry_date || ''),
        created_at: String(er.created_at || ''),
      });
      entriesByGoal.set(gId, list);
    }
  }

  const walletMap = new Map<string, FinanceWalletWithBalance>();
  for (const w of ledger.wallets) {
    walletMap.set(w.id, w);
  }

  let totalTargetBig = ZERO;
  let totalSavedBig = ZERO;
  let activeGoalsCount = 0;
  let reachedGoalsCount = 0;

  const goals: FinanceSavingsGoalWithProgress[] = (goalsRes.data || []).map((g) => {
    const gId = String(g.id);
    const targetBig = toBigIntAmount(g.target_amount);
    const rawSavedBig = savedByGoal.get(gId) ?? ZERO;
    const savedBig = rawSavedBig < ZERO ? ZERO : rawSavedBig;
    const isArchived = Boolean(g.is_archived);
    const isReached = savedBig >= targetBig;

    if (!isArchived) {
      totalTargetBig += targetBig;
      totalSavedBig += savedBig;
      if (isReached) reachedGoalsCount += 1;
      else activeGoalsCount += 1;
    }

    const targetNum = Number(targetBig);
    const savedNum = Number(savedBig);
    const remainingNum = Math.max(0, targetNum - savedNum);
    const progressPct =
      targetNum > 0 ? Math.min(100, Math.round((savedNum / targetNum) * 100)) : 0;

    const targetDate = g.target_date ? String(g.target_date) : null;
    const timeline = computeGoalTimeline(targetDate, remainingNum, todayISO);
    const linkedWallet = g.wallet_id ? walletMap.get(String(g.wallet_id)) : undefined;

    return {
      id: gId,
      owner_id: String(g.owner_id),
      wallet_id: g.wallet_id ? String(g.wallet_id) : null,
      name: String(g.name),
      target_amount: targetNum,
      target_date: targetDate,
      color: String(g.color || '#2B5400'),
      icon: String(g.icon || 'Target'),
      note: String(g.note || ''),
      is_archived: isArchived,
      created_at: String(g.created_at || ''),
      updated_at: String(g.updated_at || ''),
      wallet_name: linkedWallet?.name ?? null,
      wallet_color: linkedWallet?.color ?? null,
      saved_amount: savedNum,
      remaining_amount: remainingNum,
      progress_pct: progressPct,
      is_reached: isReached,
      days_remaining: timeline.daysRemaining,
      suggested_monthly: timeline.suggestedMonthly,
      recent_entries: entriesByGoal.get(gId) || [],
    };
  });

  return {
    planningMigrationRequired: false,
    budgets,
    hasPreviousMonthBudgets: (prevBudgetsRes.count || 0) > 0,
    totalBudgetLimit: Number(totalBudgetLimitBig),
    totalBudgetSpent: Number(totalBudgetSpentBig),
    totalMonthExpenseAllCategories: Number(totalMonthExpenseAllBig),
    overBudgetCount,
    warningBudgetCount,
    goals,
    totalTargetAmount: Number(totalTargetBig),
    totalSavedAmount: Number(totalSavedBig),
    activeGoalsCount,
    reachedGoalsCount,
  };
}

export async function getFinanceOverviewData(): Promise<FinanceOverviewSnapshot> {
  await connection();
  const todayISO = getJakartaTodayISO();
  const monthKey = todayISO.slice(0, 7);
  const ledger = await loadOwnerLedger(monthKey);
  const planning = await loadPlanningSnapshot(ledger, monthKey, todayISO);

  return {
    migrationRequired: ledger.migrationRequired,
    planningMigrationRequired: planning.planningMigrationRequired,
    currentMonthLabel: formatMonthLabel(monthKey),
    currentMonthKey: monthKey,
    totalBalance: ledger.totalBalance,
    monthlyIncome: ledger.monthlyIncome,
    monthlyExpense: ledger.monthlyExpense,
    monthlyNet: ledger.monthlyIncome - ledger.monthlyExpense,
    wallets: ledger.wallets,
    categories: ledger.categories,
    recentEntries: ledger.allEntries.slice(0, 10),
    budgetSummary: {
      totalLimit: planning.totalBudgetLimit,
      totalSpent: planning.totalBudgetSpent,
      count: planning.budgets.length,
      overCount: planning.overBudgetCount,
      warningCount: planning.warningBudgetCount,
      topBudgets: planning.budgets.slice(0, 3),
    },
    goalsSummary: {
      totalTarget: planning.totalTargetAmount,
      totalSaved: planning.totalSavedAmount,
      activeCount: planning.activeGoalsCount,
      reachedCount: planning.reachedGoalsCount,
      topGoals: planning.goals.filter((g) => !g.is_archived).slice(0, 3),
    },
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

export async function getFinanceBudgetsPageData(monthParam?: string): Promise<FinanceBudgetsPageData> {
  await connection();
  const todayISO = getJakartaTodayISO();
  const selectedMonth =
    monthParam && /^\d{4}-(0[1-9]|1[0-2])$/.test(monthParam.trim())
      ? monthParam.trim()
      : todayISO.slice(0, 7);

  const ledger = await loadOwnerLedger(selectedMonth);
  const planning = await loadPlanningSnapshot(ledger, selectedMonth, todayISO);
  const expenseCategories = ledger.categories.filter((c) => !c.is_archived && c.kind === 'expense');

  return {
    migrationRequired: ledger.migrationRequired,
    planningMigrationRequired: planning.planningMigrationRequired,
    selectedMonth,
    selectedMonthLabel: formatMonthLabel(selectedMonth),
    previousMonth: getPreviousMonthKey(selectedMonth),
    hasPreviousMonthBudgets: planning.hasPreviousMonthBudgets,
    totalBudgetLimit: planning.totalBudgetLimit,
    totalBudgetSpent: planning.totalBudgetSpent,
    totalMonthExpenseAllCategories: planning.totalMonthExpenseAllCategories,
    unbudgetedSpent: Math.max(
      0,
      planning.totalMonthExpenseAllCategories - planning.totalBudgetSpent
    ),
    overBudgetCount: planning.overBudgetCount,
    warningBudgetCount: planning.warningBudgetCount,
    budgets: planning.budgets,
    expenseCategories,
  };
}

export async function getFinanceGoalsPageData(): Promise<FinanceGoalsPageData> {
  await connection();
  const todayISO = getJakartaTodayISO();
  const monthKey = todayISO.slice(0, 7);
  const ledger = await loadOwnerLedger(monthKey);
  const planning = await loadPlanningSnapshot(ledger, monthKey, todayISO);

  return {
    migrationRequired: ledger.migrationRequired,
    planningMigrationRequired: planning.planningMigrationRequired,
    totalTargetAmount: planning.totalTargetAmount,
    totalSavedAmount: planning.totalSavedAmount,
    activeGoalsCount: planning.activeGoalsCount,
    reachedGoalsCount: planning.reachedGoalsCount,
    goals: planning.goals,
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
