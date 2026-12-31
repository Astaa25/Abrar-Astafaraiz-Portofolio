'use server';

import { revalidatePath } from 'next/cache';
import { requireAdmin } from '@/lib/auth/require-admin';
import { getJakartaTodayISO, getPreviousMonthKey } from '@/lib/finance/format';
import {
  applyPresetAllocationSchema,
  copyPreviousMonthBudgetsSchema,
  createCategorySchema,
  createRecurringSchema,
  createSavingsGoalSchema,
  createTransactionSchema,
  createTransferSchema,
  createWalletSchema,
  deleteAllocationRuleSchema,
  deleteBudgetSchema,
  deleteCategorySchema,
  deleteEntrySchema,
  deleteGoalEntrySchema,
  deleteSavingsGoalSchema,
  executeRecurringSchema,
  recordGoalEntrySchema,
  recurringIdSchema,
  updateCategorySchema,
  updateRecurringSchema,
  updateSavingsGoalSchema,
  updateTransactionSchema,
  updateWalletSchema,
  upsertAllocationRuleSchema,
  upsertBudgetSchema,
  walletIdSchema,
} from '@/lib/finance/schemas';
import type { FinanceActionResult } from '@/types/finance';

function revalidateFinanceRoutes() {
  revalidatePath('/finance', 'layout');
  revalidatePath('/finance');
  revalidatePath('/finance/transactions');
  revalidatePath('/finance/wallets');
  revalidatePath('/finance/budgets');
  revalidatePath('/finance/goals');
  revalidatePath('/finance/recurring');
  revalidatePath('/finance/calendar');
  revalidatePath('/finance/reports');
  revalidatePath('/finance/allocation');
}

function formatZodError(issues: Array<{ message: string }>): string {
  return issues[0]?.message || 'Data input tidak valid.';
}

// ============================================================================
// Tahap 1 Actions: Wallets, Categories, Transactions, Transfers
// ============================================================================
export async function createWalletAction(
  rawInput: unknown
): Promise<FinanceActionResult<{ id: string }>> {
  const auth = await requireAdmin();
  if (!auth.ok) return { ok: false, error: 'Akses ditolak.' };

  const parsed = createWalletSchema.safeParse(rawInput);
  if (!parsed.success) {
    return { ok: false, error: formatZodError(parsed.error.issues) };
  }

  const input = parsed.data;
  const openingDate = input.opening_date || getJakartaTodayISO();

  const { data: walletId, error } = await auth.supabase.rpc('finance_create_wallet_atomic', {
    p_name: input.name,
    p_wallet_type: input.wallet_type,
    p_color: input.color,
    p_icon: input.icon,
    p_opening_amount: input.opening_amount,
    p_opening_date: openingDate,
  });

  if (error || !walletId) {
    return { ok: false, error: 'Gagal membuat dompet baru.' };
  }

  revalidateFinanceRoutes();
  return { ok: true, data: { id: String(walletId) } };
}

export async function updateWalletAction(rawInput: unknown): Promise<FinanceActionResult> {
  const auth = await requireAdmin();
  if (!auth.ok) return { ok: false, error: 'Akses ditolak.' };

  const parsed = updateWalletSchema.safeParse(rawInput);
  if (!parsed.success) {
    return { ok: false, error: formatZodError(parsed.error.issues) };
  }

  const input = parsed.data;
  const updatePayload: Record<string, unknown> = {
    name: input.name,
    wallet_type: input.wallet_type,
    color: input.color,
    updated_at: new Date().toISOString(),
  };
  if (typeof input.is_archived === 'boolean') {
    updatePayload.is_archived = input.is_archived;
  }

  const { error } = await auth.supabase
    .from('finance_wallets')
    .update(updatePayload)
    .eq('id', input.id)
    .eq('owner_id', auth.user.id);

  if (error) {
    return { ok: false, error: 'Gagal memperbarui dompet.' };
  }

  revalidateFinanceRoutes();
  return { ok: true };
}

export async function deleteWalletAction(rawInput: unknown): Promise<FinanceActionResult> {
  const auth = await requireAdmin();
  if (!auth.ok) return { ok: false, error: 'Akses ditolak.' };

  const parsed = walletIdSchema.safeParse(rawInput);
  if (!parsed.success) {
    return { ok: false, error: formatZodError(parsed.error.issues) };
  }

  const { error } = await auth.supabase
    .from('finance_wallets')
    .delete()
    .eq('id', parsed.data.id)
    .eq('owner_id', auth.user.id);

  if (error) {
    if (error.code === '23503') {
      return {
        ok: false,
        error: 'Dompet sudah memiliki riwayat atau tertaut ke target/jadwal. Gunakan Arsipkan agar riwayat tetap utuh.',
      };
    }
    return { ok: false, error: 'Gagal menghapus dompet.' };
  }

  revalidateFinanceRoutes();
  return { ok: true };
}

export async function createCategoryAction(
  rawInput: unknown
): Promise<FinanceActionResult<{ id: string }>> {
  const auth = await requireAdmin();
  if (!auth.ok) return { ok: false, error: 'Akses ditolak.' };

  const parsed = createCategorySchema.safeParse(rawInput);
  if (!parsed.success) {
    return { ok: false, error: formatZodError(parsed.error.issues) };
  }

  const input = parsed.data;
  const { data, error } = await auth.supabase
    .from('finance_categories')
    .insert({
      owner_id: auth.user.id,
      name: input.name,
      kind: input.kind,
      color: input.color,
      icon: input.icon,
      sort_order: 99,
    })
    .select('id')
    .single();

  if (error || !data) {
    if (error?.code === '23505') {
      return { ok: false, error: 'Kategori dengan nama tersebut sudah ada.' };
    }
    return { ok: false, error: 'Gagal menambah kategori.' };
  }

  revalidateFinanceRoutes();
  return { ok: true, data: { id: String(data.id) } };
}

export async function updateCategoryAction(rawInput: unknown): Promise<FinanceActionResult> {
  const auth = await requireAdmin();
  if (!auth.ok) return { ok: false, error: 'Akses ditolak.' };

  const parsed = updateCategorySchema.safeParse(rawInput);
  if (!parsed.success) {
    return { ok: false, error: formatZodError(parsed.error.issues) };
  }

  const input = parsed.data;
  const payload: Record<string, unknown> = {
    name: input.name,
    color: input.color,
  };
  if (typeof input.is_archived === 'boolean') {
    payload.is_archived = input.is_archived;
  }

  const { error } = await auth.supabase
    .from('finance_categories')
    .update(payload)
    .eq('id', input.id)
    .eq('owner_id', auth.user.id);

  if (error) {
    if (error.code === '23505') {
      return { ok: false, error: 'Kategori dengan nama tersebut sudah ada.' };
    }
    return { ok: false, error: 'Gagal memperbarui kategori.' };
  }

  revalidateFinanceRoutes();
  return { ok: true };
}

export async function deleteCategoryAction(rawInput: unknown): Promise<FinanceActionResult> {
  const auth = await requireAdmin();
  if (!auth.ok) return { ok: false, error: 'Akses ditolak.' };

  const parsed = deleteCategorySchema.safeParse(rawInput);
  if (!parsed.success) {
    return { ok: false, error: formatZodError(parsed.error.issues) };
  }

  const { error } = await auth.supabase
    .from('finance_categories')
    .delete()
    .eq('id', parsed.data.id)
    .eq('owner_id', auth.user.id);

  if (error) {
    if (error.code === '23503') {
      return {
        ok: false,
        error: 'Kategori ini sudah dipakai di transaksi/jadwal. Gunakan fitur Arsipkan atau Ubah Nama agar riwayat tetap rapi.',
      };
    }
    return { ok: false, error: 'Gagal menghapus kategori.' };
  }

  revalidateFinanceRoutes();
  return { ok: true };
}

export async function createTransactionAction(
  rawInput: unknown
): Promise<FinanceActionResult<{ id: string }>> {
  const auth = await requireAdmin();
  if (!auth.ok) return { ok: false, error: 'Akses ditolak.' };

  const parsed = createTransactionSchema.safeParse(rawInput);
  if (!parsed.success) {
    return { ok: false, error: formatZodError(parsed.error.issues) };
  }

  const input = parsed.data;
  const ownerId = auth.user.id;

  if (input.category_id) {
    const { data: cat } = await auth.supabase
      .from('finance_categories')
      .select('id, kind')
      .eq('id', input.category_id)
      .eq('owner_id', ownerId)
      .maybeSingle();

    if (!cat || cat.kind !== input.transaction_type) {
      return { ok: false, error: 'Kategori tidak sesuai dengan jenis transaksi.' };
    }
  }

  const { data, error } = await auth.supabase
    .from('finance_transactions')
    .insert({
      owner_id: ownerId,
      wallet_id: input.wallet_id,
      category_id: input.category_id,
      transaction_type: input.transaction_type,
      amount: input.amount,
      note: input.note,
      transaction_date: input.transaction_date,
    })
    .select('id')
    .single();

  if (error || !data) {
    return { ok: false, error: 'Gagal menyimpan transaksi.' };
  }

  revalidateFinanceRoutes();
  return { ok: true, data: { id: String(data.id) } };
}

export async function updateTransactionAction(rawInput: unknown): Promise<FinanceActionResult> {
  const auth = await requireAdmin();
  if (!auth.ok) return { ok: false, error: 'Akses ditolak.' };

  const parsed = updateTransactionSchema.safeParse(rawInput);
  if (!parsed.success) {
    return { ok: false, error: formatZodError(parsed.error.issues) };
  }

  const input = parsed.data;
  const ownerId = auth.user.id;

  if (input.transaction_type === 'opening' && input.category_id !== null) {
    return { ok: false, error: 'Transaksi saldo awal tidak memakai kategori.' };
  }

  if (input.category_id && input.transaction_type !== 'opening') {
    const { data: cat } = await auth.supabase
      .from('finance_categories')
      .select('id, kind')
      .eq('id', input.category_id)
      .eq('owner_id', ownerId)
      .maybeSingle();

    if (!cat || cat.kind !== input.transaction_type) {
      return { ok: false, error: 'Kategori tidak sesuai dengan jenis transaksi.' };
    }
  }

  const { error } = await auth.supabase
    .from('finance_transactions')
    .update({
      wallet_id: input.wallet_id,
      category_id: input.transaction_type === 'opening' ? null : input.category_id,
      transaction_type: input.transaction_type,
      amount: input.amount,
      note: input.note,
      transaction_date: input.transaction_date,
      updated_at: new Date().toISOString(),
    })
    .eq('id', input.id)
    .eq('owner_id', ownerId);

  if (error) {
    return { ok: false, error: 'Gagal memperbarui transaksi.' };
  }

  revalidateFinanceRoutes();
  return { ok: true };
}

export async function createTransferAction(
  rawInput: unknown
): Promise<FinanceActionResult<{ id: string }>> {
  const auth = await requireAdmin();
  if (!auth.ok) return { ok: false, error: 'Akses ditolak.' };

  const parsed = createTransferSchema.safeParse(rawInput);
  if (!parsed.success) {
    return { ok: false, error: formatZodError(parsed.error.issues) };
  }

  const input = parsed.data;
  const { data: transferId, error } = await auth.supabase.rpc('finance_record_transfer_atomic', {
    p_from_wallet_id: input.from_wallet_id,
    p_to_wallet_id: input.to_wallet_id,
    p_amount: input.amount,
    p_transfer_date: input.transfer_date,
    p_note: input.note,
  });

  if (error || !transferId) {
    return { ok: false, error: 'Gagal mencatat transfer antar dompet.' };
  }

  revalidateFinanceRoutes();
  return { ok: true, data: { id: String(transferId) } };
}

export async function deleteFinanceEntryAction(rawInput: unknown): Promise<FinanceActionResult> {
  const auth = await requireAdmin();
  if (!auth.ok) return { ok: false, error: 'Akses ditolak.' };

  const parsed = deleteEntrySchema.safeParse(rawInput);
  if (!parsed.success) {
    return { ok: false, error: formatZodError(parsed.error.issues) };
  }

  const table =
    parsed.data.entry_kind === 'transfer' ? 'finance_transfers' : 'finance_transactions';

  const { error } = await auth.supabase
    .from(table)
    .delete()
    .eq('id', parsed.data.id)
    .eq('owner_id', auth.user.id);

  if (error) {
    return { ok: false, error: 'Gagal menghapus data.' };
  }

  revalidateFinanceRoutes();
  return { ok: true };
}

// ============================================================================
// Tahap 2 Actions: Category Budgets & Savings Goals
// ============================================================================
export async function upsertBudgetAction(
  rawInput: unknown
): Promise<FinanceActionResult<{ id: string }>> {
  const auth = await requireAdmin();
  if (!auth.ok) return { ok: false, error: 'Akses ditolak.' };

  const parsed = upsertBudgetSchema.safeParse(rawInput);
  if (!parsed.success) {
    return { ok: false, error: formatZodError(parsed.error.issues) };
  }

  const input = parsed.data;
  const ownerId = auth.user.id;

  const { data: cat } = await auth.supabase
    .from('finance_categories')
    .select('id, kind')
    .eq('id', input.category_id)
    .eq('owner_id', ownerId)
    .maybeSingle();

  if (!cat || cat.kind !== 'expense') {
    return { ok: false, error: 'Anggaran hanya dapat dipasang pada kategori pengeluaran.' };
  }

  const { data, error } = await auth.supabase
    .from('finance_budgets')
    .upsert(
      {
        owner_id: ownerId,
        category_id: input.category_id,
        period_month: input.period_month,
        limit_amount: input.limit_amount,
        alert_threshold_pct: input.alert_threshold_pct,
        note: input.note,
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'owner_id,period_month,category_id' }
    )
    .select('id')
    .single();

  if (error || !data) {
    return { ok: false, error: 'Gagal menyimpan anggaran kategori.' };
  }

  revalidateFinanceRoutes();
  return { ok: true, data: { id: String(data.id) } };
}

export async function deleteBudgetAction(rawInput: unknown): Promise<FinanceActionResult> {
  const auth = await requireAdmin();
  if (!auth.ok) return { ok: false, error: 'Akses ditolak.' };

  const parsed = deleteBudgetSchema.safeParse(rawInput);
  if (!parsed.success) {
    return { ok: false, error: formatZodError(parsed.error.issues) };
  }

  const { error } = await auth.supabase
    .from('finance_budgets')
    .delete()
    .eq('id', parsed.data.id)
    .eq('owner_id', auth.user.id);

  if (error) {
    return { ok: false, error: 'Gagal menghapus anggaran.' };
  }

  revalidateFinanceRoutes();
  return { ok: true };
}

export async function copyPreviousMonthBudgetsAction(
  rawInput: unknown
): Promise<FinanceActionResult<{ copiedCount: number }>> {
  const auth = await requireAdmin();
  if (!auth.ok) return { ok: false, error: 'Akses ditolak.' };

  const parsed = copyPreviousMonthBudgetsSchema.safeParse(rawInput);
  if (!parsed.success) {
    return { ok: false, error: formatZodError(parsed.error.issues) };
  }

  const ownerId = auth.user.id;
  const targetMonth = parsed.data.target_month;
  const prevMonth = getPreviousMonthKey(targetMonth);

  const [prevRes, existingRes] = await Promise.all([
    auth.supabase
      .from('finance_budgets')
      .select('category_id, limit_amount, alert_threshold_pct, note')
      .eq('owner_id', ownerId)
      .eq('period_month', prevMonth),
    auth.supabase
      .from('finance_budgets')
      .select('category_id')
      .eq('owner_id', ownerId)
      .eq('period_month', targetMonth),
  ]);

  if (prevRes.error || !prevRes.data || prevRes.data.length === 0) {
    return { ok: false, error: 'Tidak ada anggaran di bulan sebelumnya untuk disalin.' };
  }

  const existingCatIds = new Set((existingRes.data || []).map((r) => String(r.category_id)));
  const rowsToInsert = prevRes.data
    .filter((r) => !existingCatIds.has(String(r.category_id)))
    .map((r) => ({
      owner_id: ownerId,
      category_id: String(r.category_id),
      period_month: targetMonth,
      limit_amount: r.limit_amount,
      alert_threshold_pct: r.alert_threshold_pct,
      note: r.note || '',
    }));

  if (rowsToInsert.length === 0) {
    return { ok: false, error: 'Semua kategori dari bulan lalu sudah memiliki anggaran bulan ini.' };
  }

  const { error: insertErr } = await auth.supabase
    .from('finance_budgets')
    .insert(rowsToInsert);

  if (insertErr) {
    return { ok: false, error: 'Gagal menyalin anggaran dari bulan lalu.' };
  }

  revalidateFinanceRoutes();
  return { ok: true, data: { copiedCount: rowsToInsert.length } };
}

export async function createSavingsGoalAction(
  rawInput: unknown
): Promise<FinanceActionResult<{ id: string }>> {
  const auth = await requireAdmin();
  if (!auth.ok) return { ok: false, error: 'Akses ditolak.' };

  const parsed = createSavingsGoalSchema.safeParse(rawInput);
  if (!parsed.success) {
    return { ok: false, error: formatZodError(parsed.error.issues) };
  }

  const input = parsed.data;
  const ownerId = auth.user.id;

  if (input.wallet_id) {
    const { data: w } = await auth.supabase
      .from('finance_wallets')
      .select('id')
      .eq('id', input.wallet_id)
      .eq('owner_id', ownerId)
      .maybeSingle();
    if (!w) {
      return { ok: false, error: 'Dompet tertaut tidak ditemukan.' };
    }
  }

  const { data, error } = await auth.supabase
    .from('finance_savings_goals')
    .insert({
      owner_id: ownerId,
      wallet_id: input.wallet_id ?? null,
      name: input.name,
      target_amount: input.target_amount,
      target_date: input.target_date ?? null,
      color: input.color,
      icon: input.icon,
      note: input.note,
    })
    .select('id')
    .single();

  if (error || !data) {
    return { ok: false, error: 'Gagal membuat target tabungan.' };
  }

  revalidateFinanceRoutes();
  return { ok: true, data: { id: String(data.id) } };
}

export async function updateSavingsGoalAction(rawInput: unknown): Promise<FinanceActionResult> {
  const auth = await requireAdmin();
  if (!auth.ok) return { ok: false, error: 'Akses ditolak.' };

  const parsed = updateSavingsGoalSchema.safeParse(rawInput);
  if (!parsed.success) {
    return { ok: false, error: formatZodError(parsed.error.issues) };
  }

  const input = parsed.data;
  const ownerId = auth.user.id;

  if (input.wallet_id) {
    const { data: w } = await auth.supabase
      .from('finance_wallets')
      .select('id')
      .eq('id', input.wallet_id)
      .eq('owner_id', ownerId)
      .maybeSingle();
    if (!w) {
      return { ok: false, error: 'Dompet tertaut tidak ditemukan.' };
    }
  }

  const payload: Record<string, unknown> = {
    name: input.name,
    target_amount: input.target_amount,
    target_date: input.target_date ?? null,
    wallet_id: input.wallet_id ?? null,
    color: input.color,
    note: input.note,
    updated_at: new Date().toISOString(),
  };
  if (typeof input.is_archived === 'boolean') {
    payload.is_archived = input.is_archived;
  }

  const { error } = await auth.supabase
    .from('finance_savings_goals')
    .update(payload)
    .eq('id', input.id)
    .eq('owner_id', ownerId);

  if (error) {
    return { ok: false, error: 'Gagal memperbarui target tabungan.' };
  }

  revalidateFinanceRoutes();
  return { ok: true };
}

export async function deleteSavingsGoalAction(rawInput: unknown): Promise<FinanceActionResult> {
  const auth = await requireAdmin();
  if (!auth.ok) return { ok: false, error: 'Akses ditolak.' };

  const parsed = deleteSavingsGoalSchema.safeParse(rawInput);
  if (!parsed.success) {
    return { ok: false, error: formatZodError(parsed.error.issues) };
  }

  const { error } = await auth.supabase
    .from('finance_savings_goals')
    .delete()
    .eq('id', parsed.data.id)
    .eq('owner_id', auth.user.id);

  if (error) {
    return { ok: false, error: 'Gagal menghapus target tabungan.' };
  }

  revalidateFinanceRoutes();
  return { ok: true };
}

export async function recordSavingsGoalEntryAction(
  rawInput: unknown
): Promise<FinanceActionResult<{ id: string }>> {
  const auth = await requireAdmin();
  if (!auth.ok) return { ok: false, error: 'Akses ditolak.' };

  const parsed = recordGoalEntrySchema.safeParse(rawInput);
  if (!parsed.success) {
    return { ok: false, error: formatZodError(parsed.error.issues) };
  }

  const input = parsed.data;
  const { data: entryId, error } = await auth.supabase.rpc('finance_record_goal_entry_atomic', {
    p_goal_id: input.goal_id,
    p_direction: input.direction,
    p_amount: input.amount,
    p_entry_date: input.entry_date,
    p_note: input.note,
    p_from_wallet_id: input.from_wallet_id ?? null,
    p_to_wallet_id: input.to_wallet_id ?? null,
  });

  if (error || !entryId) {
    return { ok: false, error: 'Gagal mencatat mutasi target tabungan.' };
  }

  revalidateFinanceRoutes();
  return { ok: true, data: { id: String(entryId) } };
}

export async function deleteSavingsGoalEntryAction(rawInput: unknown): Promise<FinanceActionResult> {
  const auth = await requireAdmin();
  if (!auth.ok) return { ok: false, error: 'Akses ditolak.' };

  const parsed = deleteGoalEntrySchema.safeParse(rawInput);
  if (!parsed.success) {
    return { ok: false, error: formatZodError(parsed.error.issues) };
  }

  const { error } = await auth.supabase
    .from('finance_savings_entries')
    .delete()
    .eq('id', parsed.data.id)
    .eq('owner_id', auth.user.id);

  if (error) {
    return { ok: false, error: 'Gagal menghapus mutasi tabungan.' };
  }

  revalidateFinanceRoutes();
  return { ok: true };
}

// ============================================================================
// Tahap 3 Actions: Recurring Transactions & Fund Allocation Rules
// ============================================================================
export async function createRecurringAction(
  rawInput: unknown
): Promise<FinanceActionResult<{ id: string }>> {
  const auth = await requireAdmin();
  if (!auth.ok) return { ok: false, error: 'Akses ditolak.' };

  const parsed = createRecurringSchema.safeParse(rawInput);
  if (!parsed.success) {
    return { ok: false, error: formatZodError(parsed.error.issues) };
  }

  const input = parsed.data;
  const ownerId = auth.user.id;

  if (input.category_id) {
    const { data: cat } = await auth.supabase
      .from('finance_categories')
      .select('id, kind')
      .eq('id', input.category_id)
      .eq('owner_id', ownerId)
      .maybeSingle();
    if (!cat || cat.kind !== input.transaction_type) {
      return { ok: false, error: 'Kategori tidak sesuai dengan jenis jadwal.' };
    }
  }

  const { data, error } = await auth.supabase
    .from('finance_recurring_templates')
    .insert({
      owner_id: ownerId,
      wallet_id: input.wallet_id,
      category_id: input.category_id,
      title: input.title,
      transaction_type: input.transaction_type,
      amount: input.amount,
      frequency: input.frequency,
      next_due_date: input.next_due_date,
      note: input.note,
    })
    .select('id')
    .single();

  if (error || !data) {
    return { ok: false, error: 'Gagal membuat jadwal transaksi berulang.' };
  }

  revalidateFinanceRoutes();
  return { ok: true, data: { id: String(data.id) } };
}

export async function updateRecurringAction(rawInput: unknown): Promise<FinanceActionResult> {
  const auth = await requireAdmin();
  if (!auth.ok) return { ok: false, error: 'Akses ditolak.' };

  const parsed = updateRecurringSchema.safeParse(rawInput);
  if (!parsed.success) {
    return { ok: false, error: formatZodError(parsed.error.issues) };
  }

  const input = parsed.data;
  const ownerId = auth.user.id;

  if (input.category_id) {
    const { data: cat } = await auth.supabase
      .from('finance_categories')
      .select('id, kind')
      .eq('id', input.category_id)
      .eq('owner_id', ownerId)
      .maybeSingle();
    if (!cat || cat.kind !== input.transaction_type) {
      return { ok: false, error: 'Kategori tidak sesuai dengan jenis jadwal.' };
    }
  }

  const payload: Record<string, unknown> = {
    title: input.title,
    wallet_id: input.wallet_id,
    category_id: input.category_id,
    transaction_type: input.transaction_type,
    amount: input.amount,
    frequency: input.frequency,
    next_due_date: input.next_due_date,
    note: input.note,
    updated_at: new Date().toISOString(),
  };
  if (typeof input.is_active === 'boolean') {
    payload.is_active = input.is_active;
  }

  const { error } = await auth.supabase
    .from('finance_recurring_templates')
    .update(payload)
    .eq('id', input.id)
    .eq('owner_id', ownerId);

  if (error) {
    return { ok: false, error: 'Gagal memperbarui jadwal berulang.' };
  }

  revalidateFinanceRoutes();
  return { ok: true };
}

export async function deleteRecurringAction(rawInput: unknown): Promise<FinanceActionResult> {
  const auth = await requireAdmin();
  if (!auth.ok) return { ok: false, error: 'Akses ditolak.' };

  const parsed = recurringIdSchema.safeParse(rawInput);
  if (!parsed.success) {
    return { ok: false, error: formatZodError(parsed.error.issues) };
  }

  const { error } = await auth.supabase
    .from('finance_recurring_templates')
    .delete()
    .eq('id', parsed.data.id)
    .eq('owner_id', auth.user.id);

  if (error) {
    return { ok: false, error: 'Gagal menghapus jadwal berulang.' };
  }

  revalidateFinanceRoutes();
  return { ok: true };
}

export async function executeRecurringAction(
  rawInput: unknown
): Promise<FinanceActionResult<{ transactionId: string }>> {
  const auth = await requireAdmin();
  if (!auth.ok) return { ok: false, error: 'Akses ditolak.' };

  const parsed = executeRecurringSchema.safeParse(rawInput);
  if (!parsed.success) {
    return { ok: false, error: formatZodError(parsed.error.issues) };
  }

  const { data: txId, error } = await auth.supabase.rpc('finance_execute_recurring_atomic', {
    p_recurring_id: parsed.data.id,
    p_execution_date: parsed.data.execution_date ?? null,
  });

  if (error || !txId) {
    return { ok: false, error: 'Gagal mengeksekusi jadwal transaksi berulang.' };
  }

  revalidateFinanceRoutes();
  return { ok: true, data: { transactionId: String(txId) } };
}

export async function upsertAllocationRuleAction(
  rawInput: unknown
): Promise<FinanceActionResult<{ id: string }>> {
  const auth = await requireAdmin();
  if (!auth.ok) return { ok: false, error: 'Akses ditolak.' };

  const parsed = upsertAllocationRuleSchema.safeParse(rawInput);
  if (!parsed.success) {
    return { ok: false, error: formatZodError(parsed.error.issues) };
  }

  const input = parsed.data;
  const ownerId = auth.user.id;

  const { data: existingRules, error: listErr } = await auth.supabase
    .from('finance_allocation_rules')
    .select('id, percentage')
    .eq('owner_id', ownerId);

  if (listErr) {
    return { ok: false, error: 'Gagal memeriksa total persentase alokasi.' };
  }

  const otherPctSum = (existingRules || [])
    .filter((r) => String(r.id) !== input.id)
    .reduce((acc, r) => acc + Number(r.percentage || 0), 0);

  if (otherPctSum + input.percentage > 100) {
    return {
      ok: false,
      error: `Total alokasi tidak boleh melebihi 100% (sisa kuota tersedia: ${Math.max(0, 100 - otherPctSum)}%).`,
    };
  }

  if (input.wallet_id) {
    const { data: w } = await auth.supabase
      .from('finance_wallets')
      .select('id')
      .eq('id', input.wallet_id)
      .eq('owner_id', ownerId)
      .maybeSingle();
    if (!w) {
      return { ok: false, error: 'Dompet tertaut tidak ditemukan.' };
    }
  }

  if (input.id) {
    const { error: updErr } = await auth.supabase
      .from('finance_allocation_rules')
      .update({
        name: input.name,
        percentage: input.percentage,
        wallet_id: input.wallet_id ?? null,
        color: input.color,
        note: input.note,
        updated_at: new Date().toISOString(),
      })
      .eq('id', input.id)
      .eq('owner_id', ownerId);

    if (updErr) {
      if (updErr.code === '23505') {
        return { ok: false, error: 'Pos alokasi dengan nama tersebut sudah ada.' };
      }
      return { ok: false, error: 'Gagal memperbarui pos alokasi.' };
    }

    revalidateFinanceRoutes();
    return { ok: true, data: { id: input.id } };
  }

  const nextSort = (existingRules?.length || 0) + 1;
  const { data, error } = await auth.supabase
    .from('finance_allocation_rules')
    .insert({
      owner_id: ownerId,
      name: input.name,
      percentage: input.percentage,
      wallet_id: input.wallet_id ?? null,
      color: input.color,
      note: input.note,
      sort_order: input.sort_order ?? nextSort,
    })
    .select('id')
    .single();

  if (error || !data) {
    if (error?.code === '23505') {
      return { ok: false, error: 'Pos alokasi dengan nama tersebut sudah ada.' };
    }
    return { ok: false, error: 'Gagal menambah pos alokasi dana.' };
  }

  revalidateFinanceRoutes();
  return { ok: true, data: { id: String(data.id) } };
}

export async function deleteAllocationRuleAction(rawInput: unknown): Promise<FinanceActionResult> {
  const auth = await requireAdmin();
  if (!auth.ok) return { ok: false, error: 'Akses ditolak.' };

  const parsed = deleteAllocationRuleSchema.safeParse(rawInput);
  if (!parsed.success) {
    return { ok: false, error: formatZodError(parsed.error.issues) };
  }

  const { error } = await auth.supabase
    .from('finance_allocation_rules')
    .delete()
    .eq('id', parsed.data.id)
    .eq('owner_id', auth.user.id);

  if (error) {
    return { ok: false, error: 'Gagal menghapus pos alokasi.' };
  }

  revalidateFinanceRoutes();
  return { ok: true };
}

export async function applyAllocationPresetAction(
  rawInput: unknown
): Promise<FinanceActionResult> {
  const auth = await requireAdmin();
  if (!auth.ok) return { ok: false, error: 'Akses ditolak.' };

  const parsed = applyPresetAllocationSchema.safeParse(rawInput);
  if (!parsed.success) {
    return { ok: false, error: formatZodError(parsed.error.issues) };
  }

  const ownerId = auth.user.id;
  const rows =
    parsed.data.preset === '50-30-20'
      ? [
          {
            owner_id: ownerId,
            name: 'Kebutuhan Pokok (Needs)',
            percentage: 50,
            color: '#2B5400',
            note: 'Makan, transportasi, tagihan wajib, kampus',
            sort_order: 1,
          },
          {
            owner_id: ownerId,
            name: 'Keinginan & Gaya Hidup (Wants)',
            percentage: 30,
            color: '#2563EB',
            note: 'Hiburan, hobi, belanja fleksibel',
            sort_order: 2,
          },
          {
            owner_id: ownerId,
            name: 'Tabungan & Investasi (Savings)',
            percentage: 20,
            color: '#15803D',
            note: 'Dana darurat, perangkat, investasi masa depan',
            sort_order: 3,
          },
        ]
      : [
          {
            owner_id: ownerId,
            name: 'Operasional & Kebutuhan Utama',
            percentage: 60,
            color: '#2B5400',
            note: 'Biaya hidup rutin bulanan',
            sort_order: 1,
          },
          {
            owner_id: ownerId,
            name: 'Tabungan & Dana Darurat',
            percentage: 20,
            color: '#15803D',
            note: 'Simpanan jangka menengah & panjang',
            sort_order: 2,
          },
          {
            owner_id: ownerId,
            name: 'Pengembangan Diri & Fleksibel',
            percentage: 20,
            color: '#7C3AED',
            note: 'Buku, kursus, sosial, hiburan',
            sort_order: 3,
          },
        ];

  await auth.supabase
    .from('finance_allocation_rules')
    .delete()
    .eq('owner_id', ownerId);

  const { error } = await auth.supabase.from('finance_allocation_rules').insert(rows);
  if (error) {
    return { ok: false, error: 'Gagal menerapkan formula preset alokasi.' };
  }

  revalidateFinanceRoutes();
  return { ok: true };
}
