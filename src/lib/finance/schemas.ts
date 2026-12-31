import { z } from 'zod';

const isoDateRegex = /^\d{4}-\d{2}-\d{2}$/;
const monthKeyRegex = /^\d{4}-(0[1-9]|1[0-2])$/;

export const walletTypeSchema = z.enum(['cash', 'bank', 'ewallet', 'savings', 'other']);
export const categoryKindSchema = z.enum(['income', 'expense']);
export const userTransactionTypeSchema = z.enum(['income', 'expense']);
export const recurringFrequencySchema = z.enum(['daily', 'weekly', 'monthly', 'yearly']);

export const rupiahPositiveSchema = z
  .number({ invalid_type_error: 'Nominal wajib berupa angka Rupiah bulat.' })
  .int('Nominal harus bilangan bulat Rupiah.')
  .positive('Nominal harus lebih dari Rp 0.')
  .max(1_000_000_000_000_000, 'Nominal melebihi batas aman.');

export const rupiahNonNegativeSchema = z
  .number({ invalid_type_error: 'Saldo awal wajib berupa angka Rupiah bulat.' })
  .int('Saldo awal harus bilangan bulat Rupiah.')
  .min(0, 'Saldo awal tidak boleh negatif.')
  .max(1_000_000_000_000_000, 'Nominal melebihi batas aman.');

export const isoDateSchema = z
  .string()
  .trim()
  .regex(isoDateRegex, 'Format tanggal wajib YYYY-MM-DD.');

export const monthKeySchema = z
  .string()
  .trim()
  .regex(monthKeyRegex, 'Format periode bulan wajib YYYY-MM.');

// Never accept owner_id from client in any schema (.strict() rejects extra fields like owner_id)
export const createWalletSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(1, 'Nama dompet wajib diisi.')
      .max(80, 'Nama dompet maksimal 80 karakter.'),
    wallet_type: walletTypeSchema,
    color: z
      .string()
      .trim()
      .regex(/^#[0-9A-Fa-f]{6}$/, 'Warna dompet tidak valid.')
      .default('#2B5400'),
    icon: z.string().trim().min(1).max(40).default('Wallet'),
    opening_amount: rupiahNonNegativeSchema.default(0),
    opening_date: isoDateSchema.optional(),
  })
  .strict();

export const updateWalletSchema = z
  .object({
    id: z.string().uuid('ID dompet tidak valid.'),
    name: z
      .string()
      .trim()
      .min(1, 'Nama dompet wajib diisi.')
      .max(80, 'Nama dompet maksimal 80 karakter.'),
    wallet_type: walletTypeSchema,
    color: z
      .string()
      .trim()
      .regex(/^#[0-9A-Fa-f]{6}$/, 'Warna dompet tidak valid.'),
    is_archived: z.boolean().optional(),
  })
  .strict();

export const walletIdSchema = z
  .object({
    id: z.string().uuid('ID dompet tidak valid.'),
  })
  .strict();

export const createCategorySchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(1, 'Nama kategori wajib diisi.')
      .max(60, 'Nama kategori maksimal 60 karakter.'),
    kind: categoryKindSchema,
    color: z
      .string()
      .trim()
      .regex(/^#[0-9A-Fa-f]{6}$/, 'Warna kategori tidak valid.')
      .default('#2B5400'),
    icon: z.string().trim().min(1).max(40).default('Tag'),
  })
  .strict();

export const updateCategorySchema = z
  .object({
    id: z.string().uuid('ID kategori tidak valid.'),
    name: z
      .string()
      .trim()
      .min(1, 'Nama kategori wajib diisi.')
      .max(60, 'Nama kategori maksimal 60 karakter.'),
    color: z
      .string()
      .trim()
      .regex(/^#[0-9A-Fa-f]{6}$/, 'Warna kategori tidak valid.'),
    is_archived: z.boolean().optional(),
  })
  .strict();

export const deleteCategorySchema = z
  .object({
    id: z.string().uuid('ID kategori tidak valid.'),
  })
  .strict();

export const createTransactionSchema = z
  .object({
    wallet_id: z.string().uuid('Pilih dompet terlebih dahulu.'),
    category_id: z.string().uuid('Pilih kategori terlebih dahulu.').nullable(),
    transaction_type: userTransactionTypeSchema,
    amount: rupiahPositiveSchema,
    note: z.string().trim().max(280, 'Catatan maksimal 280 karakter.').default(''),
    transaction_date: isoDateSchema,
  })
  .strict();

export const updateTransactionSchema = z
  .object({
    id: z.string().uuid('ID transaksi tidak valid.'),
    wallet_id: z.string().uuid('Pilih dompet terlebih dahulu.'),
    category_id: z.string().uuid('Pilih kategori terlebih dahulu.').nullable(),
    transaction_type: z.enum(['income', 'expense', 'opening']),
    amount: rupiahPositiveSchema,
    note: z.string().trim().max(280, 'Catatan maksimal 280 karakter.').default(''),
    transaction_date: isoDateSchema,
  })
  .strict();

export const deleteEntrySchema = z
  .object({
    id: z.string().uuid('ID entri tidak valid.'),
    entry_kind: z.enum(['transaction', 'transfer']),
  })
  .strict();

export const createTransferSchema = z
  .object({
    from_wallet_id: z.string().uuid('Pilih dompet asal.'),
    to_wallet_id: z.string().uuid('Pilih dompet tujuan.'),
    amount: rupiahPositiveSchema,
    note: z.string().trim().max(280, 'Catatan maksimal 280 karakter.').default(''),
    transfer_date: isoDateSchema,
  })
  .strict()
  .refine((val) => val.from_wallet_id !== val.to_wallet_id, {
    message: 'Dompet asal dan tujuan harus berbeda.',
    path: ['to_wallet_id'],
  });

// ============================================================================
// Tahap 2: Planning Schemas (Budgets & Savings Goals)
// ============================================================================
export const upsertBudgetSchema = z
  .object({
    category_id: z.string().uuid('Pilih kategori pengeluaran.'),
    period_month: monthKeySchema,
    limit_amount: rupiahPositiveSchema,
    alert_threshold_pct: z
      .number()
      .int()
      .min(1, 'Ambang peringatan minimal 1%.')
      .max(100, 'Ambang peringatan maksimal 100%.')
      .default(80),
    note: z.string().trim().max(200, 'Catatan maksimal 200 karakter.').default(''),
  })
  .strict();

export const deleteBudgetSchema = z
  .object({
    id: z.string().uuid('ID anggaran tidak valid.'),
  })
  .strict();

export const copyPreviousMonthBudgetsSchema = z
  .object({
    target_month: monthKeySchema,
  })
  .strict();

export const createSavingsGoalSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(1, 'Nama target tabungan wajib diisi.')
      .max(80, 'Nama target maksimal 80 karakter.'),
    target_amount: rupiahPositiveSchema,
    target_date: isoDateSchema.nullable().optional(),
    wallet_id: z.string().uuid('Dompet tertaut tidak valid.').nullable().optional(),
    color: z
      .string()
      .trim()
      .regex(/^#[0-9A-Fa-f]{6}$/, 'Warna target tidak valid.')
      .default('#2B5400'),
    icon: z.string().trim().min(1).max(40).default('Target'),
    note: z.string().trim().max(240, 'Catatan maksimal 240 karakter.').default(''),
  })
  .strict();

export const updateSavingsGoalSchema = z
  .object({
    id: z.string().uuid('ID target tabungan tidak valid.'),
    name: z
      .string()
      .trim()
      .min(1, 'Nama target tabungan wajib diisi.')
      .max(80, 'Nama target maksimal 80 karakter.'),
    target_amount: rupiahPositiveSchema,
    target_date: isoDateSchema.nullable().optional(),
    wallet_id: z.string().uuid('Dompet tertaut tidak valid.').nullable().optional(),
    color: z
      .string()
      .trim()
      .regex(/^#[0-9A-Fa-f]{6}$/, 'Warna target tidak valid.'),
    note: z.string().trim().max(240, 'Catatan maksimal 240 karakter.').default(''),
    is_archived: z.boolean().optional(),
  })
  .strict();

export const deleteSavingsGoalSchema = z
  .object({
    id: z.string().uuid('ID target tabungan tidak valid.'),
  })
  .strict();

export const recordGoalEntrySchema = z
  .object({
    goal_id: z.string().uuid('ID target tabungan tidak valid.'),
    direction: z.enum(['deposit', 'withdraw']),
    amount: rupiahPositiveSchema,
    entry_date: isoDateSchema,
    note: z.string().trim().max(240, 'Catatan maksimal 240 karakter.').default(''),
    from_wallet_id: z.string().uuid('Dompet asal tidak valid.').nullable().optional(),
    to_wallet_id: z.string().uuid('Dompet tujuan tidak valid.').nullable().optional(),
  })
  .strict()
  .refine(
    (val) => {
      const hasFrom = Boolean(val.from_wallet_id);
      const hasTo = Boolean(val.to_wallet_id);
      if (!hasFrom && !hasTo) return true;
      return hasFrom && hasTo && val.from_wallet_id !== val.to_wallet_id;
    },
    {
      message: 'Pilih dompet asal dan tujuan yang berbeda untuk transfer sekaligus.',
      path: ['to_wallet_id'],
    }
  );

export const deleteGoalEntrySchema = z
  .object({
    id: z.string().uuid('ID mutasi tabungan tidak valid.'),
  })
  .strict();

// ============================================================================
// Tahap 3: Advanced Schemas (Recurring Templates & Fund Allocation Rules)
// ============================================================================
export const createRecurringSchema = z
  .object({
    title: z
      .string()
      .trim()
      .min(1, 'Nama jadwal berulang wajib diisi.')
      .max(80, 'Nama jadwal maksimal 80 karakter.'),
    wallet_id: z.string().uuid('Pilih dompet.'),
    category_id: z.string().uuid('Pilih kategori.').nullable(),
    transaction_type: userTransactionTypeSchema,
    amount: rupiahPositiveSchema,
    frequency: recurringFrequencySchema,
    next_due_date: isoDateSchema,
    note: z.string().trim().max(240, 'Catatan maksimal 240 karakter.').default(''),
  })
  .strict();

export const updateRecurringSchema = z
  .object({
    id: z.string().uuid('ID jadwal berulang tidak valid.'),
    title: z
      .string()
      .trim()
      .min(1, 'Nama jadwal berulang wajib diisi.')
      .max(80, 'Nama jadwal maksimal 80 karakter.'),
    wallet_id: z.string().uuid('Pilih dompet.'),
    category_id: z.string().uuid('Pilih kategori.').nullable(),
    transaction_type: userTransactionTypeSchema,
    amount: rupiahPositiveSchema,
    frequency: recurringFrequencySchema,
    next_due_date: isoDateSchema,
    note: z.string().trim().max(240, 'Catatan maksimal 240 karakter.').default(''),
    is_active: z.boolean().optional(),
  })
  .strict();

export const recurringIdSchema = z
  .object({
    id: z.string().uuid('ID jadwal berulang tidak valid.'),
  })
  .strict();

export const executeRecurringSchema = z
  .object({
    id: z.string().uuid('ID jadwal berulang tidak valid.'),
    execution_date: isoDateSchema.optional(),
  })
  .strict();

export const upsertAllocationRuleSchema = z
  .object({
    id: z.string().uuid('ID pos alokasi tidak valid.').optional(),
    name: z
      .string()
      .trim()
      .min(1, 'Nama pos alokasi wajib diisi.')
      .max(60, 'Nama pos maksimal 60 karakter.'),
    percentage: z
      .number({ invalid_type_error: 'Persentase wajib berupa angka bulat.' })
      .int('Persentase wajib bilangan bulat.')
      .min(1, 'Persentase minimal 1%.')
      .max(100, 'Persentase maksimal 100%.'),
    wallet_id: z.string().uuid('Dompet tertaut tidak valid.').nullable().optional(),
    color: z
      .string()
      .trim()
      .regex(/^#[0-9A-Fa-f]{6}$/, 'Warna pos tidak valid.')
      .default('#2B5400'),
    note: z.string().trim().max(200, 'Catatan maksimal 200 karakter.').default(''),
    sort_order: z.number().int().min(0).max(100).optional(),
  })
  .strict();

export const deleteAllocationRuleSchema = z
  .object({
    id: z.string().uuid('ID pos alokasi tidak valid.'),
  })
  .strict();

export const applyPresetAllocationSchema = z
  .object({
    preset: z.enum(['50-30-20', '60-20-20']),
  })
  .strict();
