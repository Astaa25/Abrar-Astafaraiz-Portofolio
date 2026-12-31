'use server';

import { revalidatePath } from 'next/cache';
import { requireAdmin } from '@/lib/auth/require-admin';
import { getJakartaTodayISO } from '@/lib/finance/format';
import {
  createCategorySchema,
  createTransactionSchema,
  createTransferSchema,
  createWalletSchema,
  deleteEntrySchema,
  updateTransactionSchema,
  updateWalletSchema,
  walletIdSchema,
} from '@/lib/finance/schemas';
import type { FinanceActionResult } from '@/types/finance';

function revalidateFinanceRoutes() {
  revalidatePath('/finance');
  revalidatePath('/finance/transactions');
  revalidatePath('/finance/wallets');
}

function formatZodError(issues: Array<{ message: string }>): string {
  return issues[0]?.message || 'Data input tidak valid.';
}

/**
 * Create a new wallet (with optional opening balance recorded atomically as a transaction).
 * Strictly uses user-session Supabase client via requireAdmin(); owner_id comes exclusively from auth.user.id.
 */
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
    // Foreign key ON DELETE RESTRICT triggers code 23503 if wallet has transactions/transfers
    if (error.code === '23503') {
      return {
        ok: false,
        error: 'Dompet sudah memiliki riwayat transaksi. Gunakan fitur Arsipkan agar riwayat saldo tetap utuh.',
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

  // Verify category matches transaction_type & owner if provided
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

