import { z } from 'zod';

const isoDateRegex = /^\d{4}-\d{2}-\d{2}$/;

export const walletTypeSchema = z.enum(['cash', 'bank', 'ewallet', 'savings', 'other']);
export const categoryKindSchema = z.enum(['income', 'expense']);
export const userTransactionTypeSchema = z.enum(['income', 'expense']);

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

