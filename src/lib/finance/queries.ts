import 'server-only';
import { connection } from 'next/server';
import { notFound } from 'next/navigation';
import type { SupabaseClient } from '@supabase/supabase-js';
import { requireAdmin } from '@/lib/auth/require-admin';
import {
  computeGoalTimeline,
  diffDaysBetweenISO,
  formatMonthLabel,
  formatRupiah,
  formatShortDate,
  formatShortMonthLabel,
  getCurrentJakartaMonthKey,
  getJakartaTodayISO,
  getLastNMonthKeys,
  getMonthCalendarGridMeta,
  getPreviousMonthKey,
  toBigIntAmount,
} from '@/lib/finance/format';
import type {
  BudgetHealthStatus,
  FinanceActivityItem,
  FinanceAllocationPageData,
  FinanceAllocationRuleWithAmount,
  FinanceBudgetsPageData,
  FinanceBudgetWithProgress,
  FinanceCalendarDaySummary,
  FinanceCalendarPageData,
  FinanceCategoryBreakdownItem,
  FinanceCategoryRow,
  FinanceGoalsPageData,
  FinanceInsightItem,
  FinanceMonthlyTrendPoint,
  FinanceNotificationItem,
  FinanceOverviewSnapshot,
  FinanceRecurringPageData,
  FinanceRecurringWithMeta,
  FinanceReportsPageData,
  FinanceSavingsEntryRow,
  FinanceSavingsGoalWithProgress,
  FinanceTransactionsPageData,
  FinanceWalletRow,
  FinanceWalletWithBalance,
  RecurringFrequency,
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
  { name: 'Jajan / Ngopi', kind: 'expense', color: '#B45309', icon: 'Coffee', sort_order: 2 },
  { name: 'Transportasi', kind: 'expense', color: '#2563EB', icon: 'Car', sort_order: 3 },
  { name: 'Laundry', kind: 'expense', color: '#0284C7', icon: 'Shirt', sort_order: 4 },
  { name: 'Belanja Harian', kind: 'expense', color: '#DB2777', icon: 'ShoppingBag', sort_order: 5 },
  { name: 'Tagihan & Kuota', kind: 'expense', color: '#7C3AED', icon: 'Zap', sort_order: 6 },
  { name: 'Kampus & Buku', kind: 'expense', color: '#0891B2', icon: 'GraduationCap', sort_order: 7 },
  { name: 'Kesehatan', kind: 'expense', color: '#DC2626', icon: 'HeartPulse', sort_order: 8 },
  { name: 'Pengeluaran Lain', kind: 'expense', color: '#57534E', icon: 'MoreHorizontal', sort_order: 9 },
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
  } else if (!categoriesRes.error && categoryRows.length <= 11) {
    // One-time user-session backfill of "Jajan / Ngopi" and "Laundry" for accounts seeded with initial 11 categories
    const existingLower = new Set(categoryRows.map((c) => c.name.trim().toLowerCase()));
    const backfillItems: Array<{
      owner_id: string;
      name: string;
      kind: 'expense';
      color: string;
      icon: string;
      sort_order: number;
    }> = [];

    if (!existingLower.has('jajan / ngopi') && !existingLower.has('jajan & ngopi')) {
      backfillItems.push({
        owner_id: ownerId,
        name: 'Jajan / Ngopi',
        kind: 'expense',
        color: '#B45309',
        icon: 'Coffee',
        sort_order: 2,
      });
    }
    if (!existingLower.has('laundry') && !existingLower.has('loundry')) {
      backfillItems.push({
        owner_id: ownerId,
        name: 'Laundry',
        kind: 'expense',
        color: '#0284C7',
        icon: 'Shirt',
        sort_order: 4,
      });
    }

    if (backfillItems.length > 0) {
      const { data: addedCats } = await supabase
        .from('finance_categories')
        .insert(backfillItems)
        .select('id, owner_id, name, kind, color, icon, sort_order, is_archived, created_at');
      if (Array.isArray(addedCats) && addedCats.length > 0) {
        categoryRows = [...categoryRows, ...(addedCats as FinanceCategoryRow[])].sort(
          (a, b) => a.kind.localeCompare(b.kind) || a.sort_order - b.sort_order || a.name.localeCompare(b.name)
        );
      }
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

  budgets.sort((a, b) => b.usage_pct - a.usage_pct || b.limit_amount - a.limit_amount);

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

async function loadRecurringSnapshot(
  ledger: RawLedgerData,
  todayISO: string
): Promise<{
  advancedMigrationRequired: boolean;
  items: FinanceRecurringWithMeta[];
  dueCount: number;
  estimatedMonthlyExpense: number;
  estimatedMonthlyIncome: number;
}> {
  if (ledger.migrationRequired) {
    return {
      advancedMigrationRequired: true,
      items: [],
      dueCount: 0,
      estimatedMonthlyExpense: 0,
      estimatedMonthlyIncome: 0,
    };
  }

  const { data, error } = await ledger.supabase
    .from('finance_recurring_templates')
    .select('id, owner_id, wallet_id, category_id, title, transaction_type, amount, frequency, next_due_date, last_executed_date, is_active, note, created_at, updated_at')
    .eq('owner_id', ledger.ownerId)
    .order('is_active', { ascending: false })
    .order('next_due_date', { ascending: true });

  if (isMissingFinanceTableError(error)) {
    return {
      advancedMigrationRequired: true,
      items: [],
      dueCount: 0,
      estimatedMonthlyExpense: 0,
      estimatedMonthlyIncome: 0,
    };
  }

  const walletMap = new Map(ledger.wallets.map((w) => [w.id, w]));
  const categoryMap = new Map(ledger.categories.map((c) => [c.id, c]));

  let dueCount = 0;
  let estExpense = 0;
  let estIncome = 0;

  const items: FinanceRecurringWithMeta[] = (data || []).map((r) => {
    const amt = Number(toBigIntAmount(r.amount));
    const freq = r.frequency as RecurringFrequency;
    const isActive = Boolean(r.is_active);
    const dueDate = String(r.next_due_date);
    const daysUntil = diffDaysBetweenISO(todayISO, dueDate);
    const isDue = isActive && daysUntil <= 0;

    if (isDue) dueCount += 1;

    if (isActive) {
      const monthlyEq =
        freq === 'daily'
          ? amt * 30
          : freq === 'weekly'
          ? Math.round((amt * 52) / 12)
          : freq === 'yearly'
          ? Math.round(amt / 12)
          : amt;

      if (r.transaction_type === 'expense') estExpense += monthlyEq;
      else estIncome += monthlyEq;
    }

    const w = walletMap.get(String(r.wallet_id));
    const c = r.category_id ? categoryMap.get(String(r.category_id)) : undefined;

    return {
      id: String(r.id),
      owner_id: String(r.owner_id),
      wallet_id: String(r.wallet_id),
      category_id: r.category_id ? String(r.category_id) : null,
      title: String(r.title),
      transaction_type: r.transaction_type as 'income' | 'expense',
      amount: amt,
      frequency: freq,
      next_due_date: dueDate,
      last_executed_date: r.last_executed_date ? String(r.last_executed_date) : null,
      is_active: isActive,
      note: String(r.note || ''),
      created_at: String(r.created_at || ''),
      updated_at: String(r.updated_at || ''),
      wallet_name: w?.name || 'Dompet',
      wallet_color: w?.color || '#2B5400',
      category_name: c?.name || (r.transaction_type === 'income' ? 'Pemasukan' : 'Pengeluaran'),
      category_color: c?.color || '#2B5400',
      days_until_due: daysUntil,
      is_due: isDue,
    };
  });

  return {
    advancedMigrationRequired: false,
    items,
    dueCount,
    estimatedMonthlyExpense: estExpense,
    estimatedMonthlyIncome: estIncome,
  };
}

function buildSmartNotifications(params: {
  wallets: FinanceWalletWithBalance[];
  budgets: FinanceBudgetWithProgress[];
  goals: FinanceSavingsGoalWithProgress[];
  recurringItems: FinanceRecurringWithMeta[];
}): FinanceNotificationItem[] {
  const alerts: FinanceNotificationItem[] = [];

  // 1. Overdue & upcoming recurring bills
  for (const rec of params.recurringItems) {
    if (!rec.is_active) continue;
    if (rec.days_until_due <= 0) {
      alerts.push({
        id: `rec-due-${rec.id}`,
        severity: 'danger',
        title: `Jatuh Tempo: ${rec.title}`,
        description: `${rec.transaction_type === 'expense' ? 'Tagihan' : 'Pemasukan'} ${formatRupiah(rec.amount)} jatuh tempo ${formatShortDate(rec.next_due_date)}.`,
        href: '/finance/recurring',
        actionLabel: 'Eksekusi',
      });
    } else if (rec.days_until_due <= 3) {
      alerts.push({
        id: `rec-soon-${rec.id}`,
        severity: 'warning',
        title: `Segera Jatuh Tempo: ${rec.title}`,
        description: `${formatRupiah(rec.amount)} dalam ${rec.days_until_due} hari (${formatShortDate(rec.next_due_date)}).`,
        href: '/finance/recurring',
        actionLabel: 'Lihat Jadwal',
      });
    }
  }

  // 2. Over-budget & warning budgets
  for (const b of params.budgets) {
    if (b.status === 'over') {
      alerts.push({
        id: `budget-over-${b.id}`,
        severity: 'danger',
        title: `Over Budget: ${b.category_name}`,
        description: `Terpakai ${formatRupiah(b.spent_amount)} dari batas ${formatRupiah(b.limit_amount)} (${b.usage_pct}%).`,
        href: '/finance/budgets',
        actionLabel: 'Cek Anggaran',
      });
    } else if (b.status === 'warning') {
      alerts.push({
        id: `budget-warn-${b.id}`,
        severity: 'warning',
        title: `Anggaran Waspada: ${b.category_name}`,
        description: `Pemakaian mencapai ${b.usage_pct}% (sisa ${formatRupiah(b.remaining_amount)}).`,
        href: '/finance/budgets',
        actionLabel: 'Cek Anggaran',
      });
    }
  }

  // 3. Negative active wallet balances
  for (const w of params.wallets) {
    if (!w.is_archived && w.computed_balance < 0) {
      alerts.push({
        id: `wallet-neg-${w.id}`,
        severity: 'danger',
        title: `Saldo Dompet Negatif: ${w.name}`,
        description: `Saldo terhitung saat ini ${formatRupiah(w.computed_balance)}. Periksa mutasi atau lakukan transfer.`,
        href: '/finance/wallets',
        actionLabel: 'Cek Dompet',
      });
    }
  }

  // 4. Savings goal deadlines & milestones
  for (const g of params.goals) {
    if (g.is_archived) continue;
    if (g.is_reached) {
      alerts.push({
        id: `goal-reached-${g.id}`,
        severity: 'success',
        title: `Target Tercapai: ${g.name}`,
        description: `Tabungan ${formatRupiah(g.saved_amount)} telah memenuhi target ${formatRupiah(g.target_amount)}.`,
        href: '/finance/goals',
        actionLabel: 'Lihat Target',
      });
    } else if (g.days_remaining !== null && g.days_remaining <= 14) {
      alerts.push({
        id: `goal-deadline-${g.id}`,
        severity: g.days_remaining < 0 ? 'danger' : 'warning',
        title:
          g.days_remaining < 0
            ? `Tenggat Target Terlewat: ${g.name}`
            : `Tenggat Target Dekat: ${g.name}`,
        description: `Masih kurang ${formatRupiah(g.remaining_amount)} (${g.progress_pct}% terkumpul).`,
        href: '/finance/goals',
        actionLabel: 'Setor Tabungan',
      });
    }
  }

  return alerts;
}

function computeAnalyticsAndInsights(params: {
  rawTransactions: RawTransactionLite[];
  categories: FinanceCategoryRow[];
  selectedMonth: string;
  todayISO: string;
}): {
  monthlyIncome: number;
  monthlyExpense: number;
  monthlyNet: number;
  savingsRatePct: number;
  dailyAverageExpense: number;
  projectedMonthExpense: number;
  prevMonthIncome: number;
  prevMonthExpense: number;
  expenseChangePct: number | null;
  trend6Months: FinanceMonthlyTrendPoint[];
  expenseByCategory: FinanceCategoryBreakdownItem[];
  incomeByCategory: FinanceCategoryBreakdownItem[];
  insights: FinanceInsightItem[];
} {
  const ZERO = BigInt(0);
  const prevMonth = getPreviousMonthKey(params.selectedMonth);
  const monthKeys6 = getLastNMonthKeys(params.selectedMonth, 6);
  const monthBuckets = new Map<string, { income: bigint; expense: bigint }>();
  for (const mk of monthKeys6) {
    monthBuckets.set(mk, { income: ZERO, expense: ZERO });
  }

  let prevIncomeBig = ZERO;
  let prevExpenseBig = ZERO;
  const expCatMap = new Map<string, { amount: bigint; count: number }>();
  const incCatMap = new Map<string, { amount: bigint; count: number }>();

  for (const tx of params.rawTransactions) {
    const mk = tx.transaction_date.slice(0, 7);
    const bucket = monthBuckets.get(mk);
    if (bucket) {
      if (tx.transaction_type === 'income') bucket.income += tx.amountBig;
      else if (tx.transaction_type === 'expense') bucket.expense += tx.amountBig;
    }

    if (mk === prevMonth) {
      if (tx.transaction_type === 'income') prevIncomeBig += tx.amountBig;
      else if (tx.transaction_type === 'expense') prevExpenseBig += tx.amountBig;
    }

    if (mk === params.selectedMonth) {
      const catKey = tx.category_id || '__uncategorized__';
      if (tx.transaction_type === 'expense') {
        const cur = expCatMap.get(catKey) || { amount: ZERO, count: 0 };
        expCatMap.set(catKey, { amount: cur.amount + tx.amountBig, count: cur.count + 1 });
      } else if (tx.transaction_type === 'income') {
        const cur = incCatMap.get(catKey) || { amount: ZERO, count: 0 };
        incCatMap.set(catKey, { amount: cur.amount + tx.amountBig, count: cur.count + 1 });
      }
    }
  }

  const selectedBucket = monthBuckets.get(params.selectedMonth) || { income: ZERO, expense: ZERO };
  const monthlyIncome = Number(selectedBucket.income);
  const monthlyExpense = Number(selectedBucket.expense);
  const monthlyNet = monthlyIncome - monthlyExpense;
  const savingsRatePct =
    monthlyIncome > 0 ? Math.round(((monthlyIncome - monthlyExpense) / monthlyIncome) * 100) : 0;

  const prevMonthIncome = Number(prevIncomeBig);
  const prevMonthExpense = Number(prevExpenseBig);
  const expenseChangePct =
    prevMonthExpense > 0
      ? Math.round(((monthlyExpense - prevMonthExpense) / prevMonthExpense) * 100)
      : null;

  const { daysInMonth } = getMonthCalendarGridMeta(params.selectedMonth);
  const isCurrentMonth = params.todayISO.startsWith(params.selectedMonth);
  const elapsedDays = isCurrentMonth
    ? Math.max(1, Math.min(daysInMonth, Number(params.todayISO.slice(8, 10)) || 1))
    : daysInMonth;
  const dailyAverageExpense = Math.round(monthlyExpense / elapsedDays);
  const projectedMonthExpense = isCurrentMonth
    ? dailyAverageExpense * daysInMonth
    : monthlyExpense;

  const trend6Months: FinanceMonthlyTrendPoint[] = monthKeys6.map((mk) => {
    const b = monthBuckets.get(mk) || { income: ZERO, expense: ZERO };
    const inc = Number(b.income);
    const exp = Number(b.expense);
    return {
      monthKey: mk,
      shortLabel: formatShortMonthLabel(mk),
      income: inc,
      expense: exp,
      net: inc - exp,
      savingsRatePct: inc > 0 ? Math.round(((inc - exp) / inc) * 100) : 0,
    };
  });

  const catLookup = new Map(params.categories.map((c) => [c.id, c]));

  const buildBreakdown = (
    map: Map<string, { amount: bigint; count: number }>,
    total: number,
    fallbackName: string
  ): FinanceCategoryBreakdownItem[] => {
    const rows: FinanceCategoryBreakdownItem[] = [];
    for (const [catId, stat] of map.entries()) {
      const cat = catLookup.get(catId);
      const amt = Number(stat.amount);
      rows.push({
        category_id: catId,
        category_name: cat?.name || fallbackName,
        category_color: cat?.color || '#57534E',
        amount: amt,
        share_pct: total > 0 ? Math.round((amt / total) * 100) : 0,
        tx_count: stat.count,
      });
    }
    rows.sort((a, b) => b.amount - a.amount);
    return rows;
  };

  const expenseByCategory = buildBreakdown(expCatMap, monthlyExpense, 'Tanpa Kategori');
  const incomeByCategory = buildBreakdown(incCatMap, monthlyIncome, 'Pemasukan Lain');

  // Automated Smart Financial Insights
  const insights: FinanceInsightItem[] = [];

  if (monthlyIncome > 0) {
    if (savingsRatePct >= 20) {
      insights.push({
        id: 'savings-rate-good',
        tone: 'positive',
        title: `Rasio Tabungan Sehat (${savingsRatePct}%)`,
        detail: `Anda menyisihkan ${formatRupiah(monthlyNet)} dari pemasukan periode ini, melampaui patokan sehat 20%.`,
      });
    } else if (savingsRatePct >= 0) {
      insights.push({
        id: 'savings-rate-thin',
        tone: 'warning',
        title: `Rasio Tabungan Tipis (${savingsRatePct}%)`,
        detail: `Surplus saat ini ${formatRupiah(monthlyNet)}. Pertimbangkan menekan pos non-prioritas agar mencapai minimal 20%.`,
      });
    } else {
      insights.push({
        id: 'savings-rate-deficit',
        tone: 'warning',
        title: 'Arus Kas Defisit Periode Ini',
        detail: `Pengeluaran melebihi pemasukan sebesar ${formatRupiah(Math.abs(monthlyNet))}. Evaluasi pos pengeluaran terbesar Anda.`,
      });
    }
  }

  if (expenseByCategory.length > 0) {
    const top = expenseByCategory[0];
    insights.push({
      id: 'top-expense-category',
      tone: top.share_pct >= 50 ? 'warning' : 'neutral',
      title: `Pos Terbesar: ${top.category_name} (${top.share_pct}%)`,
      detail: `Menyerap ${formatRupiah(top.amount)} dari ${top.tx_count} transaksi pengeluaran pada periode ini.`,
    });
  }

  if (expenseChangePct !== null) {
    insights.push({
      id: 'mom-expense-delta',
      tone: expenseChangePct <= 0 ? 'positive' : 'warning',
      title:
        expenseChangePct <= 0
          ? `Pengeluaran Turun ${Math.abs(expenseChangePct)}% vs Bulan Lalu`
          : `Pengeluaran Naik ${expenseChangePct}% vs Bulan Lalu`,
      detail: `Periode ini ${formatRupiah(monthlyExpense)} dibanding ${formatRupiah(prevMonthExpense)} pada bulan sebelumnya.`,
    });
  }

  if (monthlyExpense > 0 && isCurrentMonth) {
    insights.push({
      id: 'daily-burn-rate',
      tone: 'neutral',
      title: `Laju Harian ${formatRupiah(dailyAverageExpense)}/hari`,
      detail: `Berdasarkan ${elapsedDays} hari berjalan, estimasi total pengeluaran akhir bulan sekitar ${formatRupiah(projectedMonthExpense)}.`,
    });
  }

  return {
    monthlyIncome,
    monthlyExpense,
    monthlyNet,
    savingsRatePct,
    dailyAverageExpense,
    projectedMonthExpense,
    prevMonthIncome,
    prevMonthExpense,
    expenseChangePct,
    trend6Months,
    expenseByCategory,
    incomeByCategory,
    insights,
  };
}

// ============================================================================
// Exported Server Data Loaders (All call `await connection()` first!)
// ============================================================================
export async function getFinanceNotificationsData(): Promise<FinanceNotificationItem[]> {
  await connection();
  const todayISO = getJakartaTodayISO();
  const monthKey = todayISO.slice(0, 7);
  const ledger = await loadOwnerLedger(monthKey);
  if (ledger.migrationRequired) return [];

  const [planning, recurring] = await Promise.all([
    loadPlanningSnapshot(ledger, monthKey, todayISO),
    loadRecurringSnapshot(ledger, todayISO),
  ]);

  return buildSmartNotifications({
    wallets: ledger.wallets,
    budgets: planning.budgets,
    goals: planning.goals,
    recurringItems: recurring.items,
  });
}

export async function getFinanceOverviewData(): Promise<FinanceOverviewSnapshot> {
  await connection();
  const todayISO = getJakartaTodayISO();
  const monthKey = todayISO.slice(0, 7);
  const ledger = await loadOwnerLedger(monthKey);

  const [planning, recurring] = await Promise.all([
    loadPlanningSnapshot(ledger, monthKey, todayISO),
    loadRecurringSnapshot(ledger, todayISO),
  ]);

  const notifications = buildSmartNotifications({
    wallets: ledger.wallets,
    budgets: planning.budgets,
    goals: planning.goals,
    recurringItems: recurring.items,
  });

  const analytics = computeAnalyticsAndInsights({
    rawTransactions: ledger.rawTransactions,
    categories: ledger.categories,
    selectedMonth: monthKey,
    todayISO,
  });

  return {
    migrationRequired: ledger.migrationRequired,
    planningMigrationRequired: planning.planningMigrationRequired,
    advancedMigrationRequired: recurring.advancedMigrationRequired,
    currentMonthLabel: formatMonthLabel(monthKey),
    currentMonthKey: monthKey,
    totalBalance: ledger.totalBalance,
    monthlyIncome: ledger.monthlyIncome,
    monthlyExpense: ledger.monthlyExpense,
    monthlyNet: ledger.monthlyIncome - ledger.monthlyExpense,
    wallets: ledger.wallets,
    categories: ledger.categories,
    recentEntries: ledger.allEntries.slice(0, 10),
    notifications,
    insights: analytics.insights.slice(0, 3),
    dueRecurringCount: recurring.dueCount,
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
    allCategories: ledger.categories,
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

export async function getFinanceRecurringPageData(): Promise<FinanceRecurringPageData> {
  await connection();
  const todayISO = getJakartaTodayISO();
  const ledger = await loadOwnerLedger(todayISO.slice(0, 7));
  const recurring = await loadRecurringSnapshot(ledger, todayISO);

  return {
    migrationRequired: ledger.migrationRequired,
    advancedMigrationRequired: recurring.advancedMigrationRequired,
    todayISO,
    dueCount: recurring.dueCount,
    estimatedMonthlyExpense: recurring.estimatedMonthlyExpense,
    estimatedMonthlyIncome: recurring.estimatedMonthlyIncome,
    items: recurring.items,
    wallets: ledger.wallets,
    categories: ledger.categories,
  };
}

export async function getFinanceCalendarPageData(monthParam?: string): Promise<FinanceCalendarPageData> {
  await connection();
  const todayISO = getJakartaTodayISO();
  const selectedMonth =
    monthParam && /^\d{4}-(0[1-9]|1[0-2])$/.test(monthParam.trim())
      ? monthParam.trim()
      : todayISO.slice(0, 7);

  const ledger = await loadOwnerLedger(selectedMonth);
  const recurring = await loadRecurringSnapshot(ledger, todayISO);
  const meta = getMonthCalendarGridMeta(selectedMonth);

  const dayMap = new Map<string, FinanceCalendarDaySummary>();
  for (let d = 1; d <= meta.daysInMonth; d += 1) {
    const iso = `${selectedMonth}-${String(d).padStart(2, '0')}`;
    dayMap.set(iso, {
      date: iso,
      dayOfMonth: d,
      income: 0,
      expense: 0,
      transferCount: 0,
      entries: [],
      recurringDue: [],
    });
  }

  for (const entry of ledger.allEntries) {
    if (!entry.date.startsWith(selectedMonth)) continue;
    const cell = dayMap.get(entry.date);
    if (!cell) continue;
    cell.entries.push(entry);
    if (entry.entry_kind === 'transaction') {
      if (entry.transaction_type === 'income') cell.income += entry.amount;
      else if (entry.transaction_type === 'expense') cell.expense += entry.amount;
    } else {
      cell.transferCount += 1;
    }
  }

  for (const rec of recurring.items) {
    if (!rec.is_active || !rec.next_due_date.startsWith(selectedMonth)) continue;
    const cell = dayMap.get(rec.next_due_date);
    if (cell) {
      cell.recurringDue.push(rec);
    }
  }

  const days = Array.from(dayMap.values());
  const activeDaysCount = days.filter(
    (d) => d.entries.length > 0 || d.recurringDue.length > 0
  ).length;

  return {
    migrationRequired: ledger.migrationRequired,
    advancedMigrationRequired: recurring.advancedMigrationRequired,
    todayISO,
    selectedMonth,
    selectedMonthLabel: formatMonthLabel(selectedMonth),
    firstWeekdayOffset: meta.firstWeekdayOffset,
    daysInMonth: meta.daysInMonth,
    monthlyIncome: ledger.monthlyIncome,
    monthlyExpense: ledger.monthlyExpense,
    activeDaysCount,
    days,
    wallets: ledger.wallets,
    categories: ledger.categories,
  };
}

export async function getFinanceReportsPageData(monthParam?: string): Promise<FinanceReportsPageData> {
  await connection();
  const todayISO = getJakartaTodayISO();
  const selectedMonth =
    monthParam && /^\d{4}-(0[1-9]|1[0-2])$/.test(monthParam.trim())
      ? monthParam.trim()
      : todayISO.slice(0, 7);

  const ledger = await loadOwnerLedger(selectedMonth);
  const analytics = computeAnalyticsAndInsights({
    rawTransactions: ledger.rawTransactions,
    categories: ledger.categories,
    selectedMonth,
    todayISO,
  });

  return {
    migrationRequired: ledger.migrationRequired,
    selectedMonth,
    selectedMonthLabel: formatMonthLabel(selectedMonth),
    ...analytics,
  };
}

export async function getFinanceAllocationPageData(): Promise<FinanceAllocationPageData> {
  await connection();
  const todayISO = getJakartaTodayISO();
  const monthKey = todayISO.slice(0, 7);
  const ledger = await loadOwnerLedger(monthKey);

  if (ledger.migrationRequired) {
    return {
      migrationRequired: true,
      advancedMigrationRequired: true,
      currentMonthLabel: formatMonthLabel(monthKey),
      monthlyIncomeBasis: 0,
      totalPercentage: 0,
      unallocatedPercentage: 100,
      rules: [],
      wallets: [],
    };
  }

  const { data, error } = await ledger.supabase
    .from('finance_allocation_rules')
    .select('id, owner_id, wallet_id, name, percentage, color, note, sort_order, created_at, updated_at')
    .eq('owner_id', ledger.ownerId)
    .order('sort_order', { ascending: true })
    .order('created_at', { ascending: true });

  if (isMissingFinanceTableError(error)) {
    return {
      migrationRequired: false,
      advancedMigrationRequired: true,
      currentMonthLabel: formatMonthLabel(monthKey),
      monthlyIncomeBasis: ledger.monthlyIncome,
      totalPercentage: 0,
      unallocatedPercentage: 100,
      rules: [],
      wallets: ledger.wallets,
    };
  }

  const walletMap = new Map(ledger.wallets.map((w) => [w.id, w]));
  const basisBig = BigInt(ledger.monthlyIncome);
  let totalPct = 0;

  const rules: FinanceAllocationRuleWithAmount[] = (data || []).map((r) => {
    const pct = Number(r.percentage || 0);
    totalPct += pct;
    const w = r.wallet_id ? walletMap.get(String(r.wallet_id)) : undefined;
    const allocAmount = Number((basisBig * BigInt(pct)) / BigInt(100));

    return {
      id: String(r.id),
      owner_id: String(r.owner_id),
      wallet_id: r.wallet_id ? String(r.wallet_id) : null,
      name: String(r.name),
      percentage: pct,
      color: String(r.color || '#2B5400'),
      note: String(r.note || ''),
      sort_order: Number(r.sort_order || 0),
      created_at: String(r.created_at || ''),
      updated_at: String(r.updated_at || ''),
      wallet_name: w?.name ?? null,
      wallet_balance: w?.computed_balance ?? null,
      allocated_monthly_amount: allocAmount,
    };
  });

  return {
    migrationRequired: false,
    advancedMigrationRequired: false,
    currentMonthLabel: formatMonthLabel(monthKey),
    monthlyIncomeBasis: ledger.monthlyIncome,
    totalPercentage: totalPct,
    unallocatedPercentage: Math.max(0, 100 - totalPct),
    rules,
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
