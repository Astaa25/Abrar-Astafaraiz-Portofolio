-- Supabase Migration: 20261231010000_finance_mvp.sql
-- Module: Personal Finance Tracker (Tahap 1 MVP)
-- Rules enforced:
--   1. RLS enabled & forced on all finance_* tables; SELECT/INSERT/UPDATE/DELETE require
--      owner_id = auth.uid() AND membership in public.admin_roles (role = 'admin').
--      Role `anon` has zero table privileges and zero policies.
--   2. Composite foreign keys with (id, owner_id) prevent cross-owner references.
--   3. Monetary values stored as BIGINT Rupiah (> 0). Wallet balances are computed from
--      transactions and transfers, never stored manually.
--   4. Transfers are recorded atomically in finance_transfers and excluded from income/expense.

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ============================================================================
-- 1. finance_wallets (No manual balance column; balance is derived dynamically)
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.finance_wallets (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    owner_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    name TEXT NOT NULL CHECK (char_length(btrim(name)) BETWEEN 1 AND 80),
    wallet_type TEXT NOT NULL DEFAULT 'cash'
        CHECK (wallet_type IN ('cash', 'bank', 'ewallet', 'savings', 'other')),
    color TEXT NOT NULL DEFAULT '#2B5400' CHECK (char_length(color) <= 24),
    icon TEXT NOT NULL DEFAULT 'Wallet' CHECK (char_length(icon) <= 40),
    sort_order INT NOT NULL DEFAULT 0,
    is_archived BOOLEAN NOT NULL DEFAULT false,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT uq_finance_wallets_id_owner UNIQUE (id, owner_id)
);

CREATE INDEX IF NOT EXISTS idx_finance_wallets_owner_sort
    ON public.finance_wallets (owner_id, is_archived, sort_order, created_at);

-- ============================================================================
-- 2. finance_categories
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.finance_categories (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    owner_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    name TEXT NOT NULL CHECK (char_length(btrim(name)) BETWEEN 1 AND 60),
    kind TEXT NOT NULL CHECK (kind IN ('income', 'expense')),
    color TEXT NOT NULL DEFAULT '#2B5400' CHECK (char_length(color) <= 24),
    icon TEXT NOT NULL DEFAULT 'Tag' CHECK (char_length(icon) <= 40),
    sort_order INT NOT NULL DEFAULT 0,
    is_archived BOOLEAN NOT NULL DEFAULT false,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT uq_finance_categories_id_owner UNIQUE (id, owner_id),
    CONSTRAINT uq_finance_categories_owner_kind_name UNIQUE (owner_id, kind, name)
);

CREATE INDEX IF NOT EXISTS idx_finance_categories_owner_kind
    ON public.finance_categories (owner_id, kind, is_archived, sort_order);

-- ============================================================================
-- 3. finance_transactions
--    transaction_type:
--      - 'income'  : counted in wallet balance (+) and monthly income
--      - 'expense' : counted in wallet balance (-) and monthly expense
--      - 'opening' : initial/opening wallet balance (+), excluded from monthly income/expense
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.finance_transactions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    owner_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    wallet_id UUID NOT NULL,
    category_id UUID,
    transaction_type TEXT NOT NULL
        CHECK (transaction_type IN ('income', 'expense', 'opening')),
    amount BIGINT NOT NULL CHECK (amount > 0),
    note TEXT NOT NULL DEFAULT '' CHECK (char_length(note) <= 280),
    transaction_date DATE NOT NULL DEFAULT CURRENT_DATE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT chk_finance_tx_opening_category CHECK (
        (transaction_type = 'opening' AND category_id IS NULL)
        OR (transaction_type IN ('income', 'expense'))
    ),
    CONSTRAINT fk_finance_tx_wallet_owner
        FOREIGN KEY (wallet_id, owner_id)
        REFERENCES public.finance_wallets (id, owner_id)
        ON DELETE RESTRICT,
    CONSTRAINT fk_finance_tx_category_owner
        FOREIGN KEY (category_id, owner_id)
        REFERENCES public.finance_categories (id, owner_id)
        ON DELETE RESTRICT
);

CREATE INDEX IF NOT EXISTS idx_finance_tx_owner_date
    ON public.finance_transactions (owner_id, transaction_date DESC, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_finance_tx_owner_wallet
    ON public.finance_transactions (owner_id, wallet_id);

CREATE INDEX IF NOT EXISTS idx_finance_tx_owner_type_date
    ON public.finance_transactions (owner_id, transaction_type, transaction_date DESC);

-- ============================================================================
-- 4. finance_transfers (Atomic inter-wallet transfer; never counted as income/expense)
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.finance_transfers (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    owner_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    from_wallet_id UUID NOT NULL,
    to_wallet_id UUID NOT NULL,
    amount BIGINT NOT NULL CHECK (amount > 0),
    note TEXT NOT NULL DEFAULT '' CHECK (char_length(note) <= 280),
    transfer_date DATE NOT NULL DEFAULT CURRENT_DATE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT chk_finance_transfer_distinct_wallets
        CHECK (from_wallet_id <> to_wallet_id),
    CONSTRAINT fk_finance_transfer_from_wallet_owner
        FOREIGN KEY (from_wallet_id, owner_id)
        REFERENCES public.finance_wallets (id, owner_id)
        ON DELETE RESTRICT,
    CONSTRAINT fk_finance_transfer_to_wallet_owner
        FOREIGN KEY (to_wallet_id, owner_id)
        REFERENCES public.finance_wallets (id, owner_id)
        ON DELETE RESTRICT
);

CREATE INDEX IF NOT EXISTS idx_finance_transfers_owner_date
    ON public.finance_transfers (owner_id, transfer_date DESC, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_finance_transfers_owner_from
    ON public.finance_transfers (owner_id, from_wallet_id);

CREATE INDEX IF NOT EXISTS idx_finance_transfers_owner_to
    ON public.finance_transfers (owner_id, to_wallet_id);

-- ============================================================================
-- 5. Atomic helper RPCs (SECURITY INVOKER — runs under user session & RLS!)
-- ============================================================================

-- Atomic wallet creation with optional opening balance transaction in a single DB transaction
CREATE OR REPLACE FUNCTION public.finance_create_wallet_atomic(
    p_name TEXT,
    p_wallet_type TEXT,
    p_color TEXT,
    p_icon TEXT,
    p_opening_amount BIGINT DEFAULT 0,
    p_opening_date DATE DEFAULT CURRENT_DATE
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = public
AS $$
DECLARE
    v_uid UUID := auth.uid();
    v_wallet_id UUID;
    v_next_sort INT;
BEGIN
    IF v_uid IS NULL OR NOT EXISTS (
        SELECT 1 FROM public.admin_roles ar WHERE ar.user_id = v_uid AND ar.role = 'admin'
    ) THEN
        RAISE EXCEPTION 'Forbidden' USING ERRCODE = '42501';
    END IF;

    IF p_opening_amount < 0 THEN
        RAISE EXCEPTION 'Saldo awal tidak boleh negatif' USING ERRCODE = '22023';
    END IF;

    SELECT COALESCE(MAX(sort_order), 0) + 1
    INTO v_next_sort
    FROM public.finance_wallets
    WHERE owner_id = v_uid;

    INSERT INTO public.finance_wallets (
        owner_id, name, wallet_type, color, icon, sort_order
    )
    VALUES (
        v_uid, btrim(p_name), p_wallet_type, p_color, p_icon, v_next_sort
    )
    RETURNING id INTO v_wallet_id;

    IF p_opening_amount > 0 THEN
        INSERT INTO public.finance_transactions (
            owner_id, wallet_id, category_id, transaction_type, amount, note, transaction_date
        )
        VALUES (
            v_uid, v_wallet_id, NULL, 'opening', p_opening_amount, 'Saldo awal dompet', COALESCE(p_opening_date, CURRENT_DATE)
        );
    END IF;

    RETURN v_wallet_id;
END;
$$;

-- Atomic inter-wallet transfer locking both owned wallets in deterministic order
CREATE OR REPLACE FUNCTION public.finance_record_transfer_atomic(
    p_from_wallet_id UUID,
    p_to_wallet_id UUID,
    p_amount BIGINT,
    p_transfer_date DATE DEFAULT CURRENT_DATE,
    p_note TEXT DEFAULT ''
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = public
AS $$
DECLARE
    v_uid UUID := auth.uid();
    v_locked_count INT;
    v_transfer_id UUID;
BEGIN
    IF v_uid IS NULL OR NOT EXISTS (
        SELECT 1 FROM public.admin_roles ar WHERE ar.user_id = v_uid AND ar.role = 'admin'
    ) THEN
        RAISE EXCEPTION 'Forbidden' USING ERRCODE = '42501';
    END IF;

    IF p_from_wallet_id = p_to_wallet_id THEN
        RAISE EXCEPTION 'Dompet asal dan tujuan harus berbeda' USING ERRCODE = '22023';
    END IF;

    IF p_amount <= 0 THEN
        RAISE EXCEPTION 'Nominal transfer harus lebih dari 0' USING ERRCODE = '22023';
    END IF;

    -- Lock both wallets owned by v_uid in deterministic UUID order to prevent deadlocks
    SELECT COUNT(*)
    INTO v_locked_count
    FROM (
        SELECT id
        FROM public.finance_wallets
        WHERE owner_id = v_uid
          AND is_archived = false
          AND id IN (p_from_wallet_id, p_to_wallet_id)
        ORDER BY id
        FOR SHARE
    ) locked_wallets;

    IF v_locked_count <> 2 THEN
        RAISE EXCEPTION 'Dompet asal atau tujuan tidak valid / sudah diarsipkan' USING ERRCODE = '22023';
    END IF;

    INSERT INTO public.finance_transfers (
        owner_id, from_wallet_id, to_wallet_id, amount, note, transfer_date
    )
    VALUES (
        v_uid, p_from_wallet_id, p_to_wallet_id, p_amount, COALESCE(btrim(p_note), ''), COALESCE(p_transfer_date, CURRENT_DATE)
    )
    RETURNING id INTO v_transfer_id;

    RETURN v_transfer_id;
END;
$$;

REVOKE ALL ON FUNCTION public.finance_create_wallet_atomic(TEXT, TEXT, TEXT, TEXT, BIGINT, DATE) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.finance_create_wallet_atomic(TEXT, TEXT, TEXT, TEXT, BIGINT, DATE) TO authenticated;

REVOKE ALL ON FUNCTION public.finance_record_transfer_atomic(UUID, UUID, BIGINT, DATE, TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.finance_record_transfer_atomic(UUID, UUID, BIGINT, DATE, TEXT) TO authenticated;

-- ============================================================================
-- 6. Strict Privileges & Row Level Security (owner_id = auth.uid() AND admin_roles)
-- ============================================================================
REVOKE ALL ON public.finance_wallets FROM PUBLIC, anon;
REVOKE ALL ON public.finance_categories FROM PUBLIC, anon;
REVOKE ALL ON public.finance_transactions FROM PUBLIC, anon;
REVOKE ALL ON public.finance_transfers FROM PUBLIC, anon;

GRANT SELECT, INSERT, UPDATE, DELETE ON public.finance_wallets TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.finance_categories TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.finance_transactions TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.finance_transfers TO authenticated;

ALTER TABLE public.finance_wallets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.finance_wallets FORCE ROW LEVEL SECURITY;

ALTER TABLE public.finance_categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.finance_categories FORCE ROW LEVEL SECURITY;

ALTER TABLE public.finance_transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.finance_transactions FORCE ROW LEVEL SECURITY;

ALTER TABLE public.finance_transfers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.finance_transfers FORCE ROW LEVEL SECURITY;

DO $$
DECLARE
    tbl TEXT;
    pol RECORD;
    fin_tables TEXT[] := ARRAY[
        'finance_wallets',
        'finance_categories',
        'finance_transactions',
        'finance_transfers'
    ];
    admin_owner_check TEXT :=
        '(owner_id = auth.uid() AND EXISTS (SELECT 1 FROM public.admin_roles ar WHERE ar.user_id = auth.uid() AND ar.role = ''admin''))';
BEGIN
    FOREACH tbl IN ARRAY fin_tables
    LOOP
        FOR pol IN
            SELECT policyname
            FROM pg_policies
            WHERE schemaname = 'public' AND tablename = tbl
        LOOP
            EXECUTE format('DROP POLICY IF EXISTS %I ON public.%I', pol.policyname, tbl);
        END LOOP;

        EXECUTE format(
            'CREATE POLICY %I ON public.%I FOR SELECT TO authenticated USING %s',
            tbl || '_select_owner_admin', tbl, admin_owner_check
        );
        EXECUTE format(
            'CREATE POLICY %I ON public.%I FOR INSERT TO authenticated WITH CHECK %s',
            tbl || '_insert_owner_admin', tbl, admin_owner_check
        );
        EXECUTE format(
            'CREATE POLICY %I ON public.%I FOR UPDATE TO authenticated USING %s WITH CHECK %s',
            tbl || '_update_owner_admin', tbl, admin_owner_check, admin_owner_check
        );
        EXECUTE format(
            'CREATE POLICY %I ON public.%I FOR DELETE TO authenticated USING %s',
            tbl || '_delete_owner_admin', tbl, admin_owner_check
        );
    END LOOP;
END $$;

-- ============================================================================
-- 7. Seed default categories for registered admin(s) so mobile entry is instant
-- ============================================================================
INSERT INTO public.finance_categories (owner_id, name, kind, color, icon, sort_order)
SELECT ar.user_id, seed.name, seed.kind, seed.color, seed.icon, seed.sort_order
FROM public.admin_roles ar
CROSS JOIN (
    VALUES
        ('Makan & Minum', 'expense', '#D97706', 'Utensils', 1),
        ('Transportasi', 'expense', '#2563EB', 'Car', 2),
        ('Belanja Harian', 'expense', '#DB2777', 'ShoppingBag', 3),
        ('Tagihan & Kuota', 'expense', '#7C3AED', 'Zap', 4),
        ('Kampus & Buku', 'expense', '#0891B2', 'GraduationCap', 5),
        ('Kesehatan', 'expense', '#DC2626', 'HeartPulse', 6),
        ('Pengeluaran Lain', 'expense', '#57534E', 'MoreHorizontal', 7),
        ('Gaji & Uang Saku', 'income', '#15803D', 'Wallet', 1),
        ('Proyek & Freelance', 'income', '#2B5400', 'Code2', 2),
        ('Beasiswa & Hadiah', 'income', '#0D9488', 'Award', 3),
        ('Pemasukan Lain', 'income', '#4D7C0F', 'PlusCircle', 4)
) AS seed(name, kind, color, icon, sort_order)
WHERE ar.role = 'admin'
ON CONFLICT (owner_id, kind, name) DO NOTHING;

