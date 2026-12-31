-- Supabase Migration: 20270101000000_finance_planning.sql
-- Module: Personal Finance Tracker — Tahap 2 (Perencanaan: Anggaran Kategori & Target Tabungan)
-- Rules enforced:
--   1. RLS enabled & forced on all finance_* tables; SELECT/INSERT/UPDATE/DELETE require
--      owner_id = auth.uid() AND membership in public.admin_roles (role = 'admin').
--      Role `anon` has zero privileges and zero policies.
--   2. Composite foreign keys with (id, owner_id) prevent cross-owner references.
--   3. All nominal values stored as BIGINT Rupiah (> 0).
--   4. Zero manually stored balances:
--      - Budget realization is computed dynamically from finance_transactions ('expense').
--      - Savings goal balance is computed dynamically from finance_savings_entries ('deposit' / 'withdraw').

-- Ensure finance_transfers has UNIQUE (id, owner_id) so composite FKs can reference it
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1
        FROM pg_constraint
        WHERE conname = 'uq_finance_transfers_id_owner'
          AND conrelid = 'public.finance_transfers'::regclass
    ) THEN
        ALTER TABLE public.finance_transfers
            ADD CONSTRAINT uq_finance_transfers_id_owner UNIQUE (id, owner_id);
    END IF;
END $$;

-- ============================================================================
-- 1. finance_budgets (Monthly Budget per Expense Category; spent is computed)
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.finance_budgets (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    owner_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    category_id UUID NOT NULL,
    period_month TEXT NOT NULL
        CHECK (period_month ~ '^\d{4}-(0[1-9]|1[0-2])$'),
    limit_amount BIGINT NOT NULL CHECK (limit_amount > 0),
    alert_threshold_pct INT NOT NULL DEFAULT 80
        CHECK (alert_threshold_pct BETWEEN 1 AND 100),
    note TEXT NOT NULL DEFAULT '' CHECK (char_length(note) <= 200),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT uq_finance_budgets_id_owner UNIQUE (id, owner_id),
    CONSTRAINT uq_finance_budgets_owner_month_category UNIQUE (owner_id, period_month, category_id),
    CONSTRAINT fk_finance_budgets_category_owner
        FOREIGN KEY (category_id, owner_id)
        REFERENCES public.finance_categories (id, owner_id)
        ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_finance_budgets_owner_month
    ON public.finance_budgets (owner_id, period_month);

-- ============================================================================
-- 2. finance_savings_goals (Target Tabungan; saved balance is computed)
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.finance_savings_goals (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    owner_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    wallet_id UUID,
    name TEXT NOT NULL CHECK (char_length(btrim(name)) BETWEEN 1 AND 80),
    target_amount BIGINT NOT NULL CHECK (target_amount > 0),
    target_date DATE,
    color TEXT NOT NULL DEFAULT '#2B5400' CHECK (char_length(color) <= 24),
    icon TEXT NOT NULL DEFAULT 'Target' CHECK (char_length(icon) <= 40),
    note TEXT NOT NULL DEFAULT '' CHECK (char_length(note) <= 240),
    is_archived BOOLEAN NOT NULL DEFAULT false,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT uq_finance_savings_goals_id_owner UNIQUE (id, owner_id),
    CONSTRAINT fk_finance_goals_wallet_owner
        FOREIGN KEY (wallet_id, owner_id)
        REFERENCES public.finance_wallets (id, owner_id)
        ON DELETE RESTRICT
);

CREATE INDEX IF NOT EXISTS idx_finance_savings_goals_owner
    ON public.finance_savings_goals (owner_id, is_archived, created_at DESC);

-- ============================================================================
-- 3. finance_savings_entries (Deposit / Withdraw Ledger for Savings Goals)
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.finance_savings_entries (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    owner_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    goal_id UUID NOT NULL,
    transfer_id UUID,
    direction TEXT NOT NULL CHECK (direction IN ('deposit', 'withdraw')),
    amount BIGINT NOT NULL CHECK (amount > 0),
    note TEXT NOT NULL DEFAULT '' CHECK (char_length(note) <= 240),
    entry_date DATE NOT NULL DEFAULT CURRENT_DATE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT uq_finance_savings_entries_id_owner UNIQUE (id, owner_id),
    CONSTRAINT fk_finance_savings_entries_goal_owner
        FOREIGN KEY (goal_id, owner_id)
        REFERENCES public.finance_savings_goals (id, owner_id)
        ON DELETE CASCADE,
    CONSTRAINT fk_finance_savings_entries_transfer_owner
        FOREIGN KEY (transfer_id, owner_id)
        REFERENCES public.finance_transfers (id, owner_id)
        ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_finance_savings_entries_owner_goal_date
    ON public.finance_savings_entries (owner_id, goal_id, entry_date DESC, created_at DESC);

-- ============================================================================
-- 4. Atomic Helper RPC (SECURITY INVOKER — runs strictly under user session & RLS)
--    Records a savings deposit/withdrawal, optionally executing an atomic inter-wallet
--    transfer in the exact same transaction.
-- ============================================================================
CREATE OR REPLACE FUNCTION public.finance_record_goal_entry_atomic(
    p_goal_id UUID,
    p_direction TEXT,
    p_amount BIGINT,
    p_entry_date DATE DEFAULT CURRENT_DATE,
    p_note TEXT DEFAULT '',
    p_from_wallet_id UUID DEFAULT NULL,
    p_to_wallet_id UUID DEFAULT NULL
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = public
AS $$
DECLARE
    v_uid UUID := auth.uid();
    v_goal_exists BOOLEAN;
    v_transfer_id UUID := NULL;
    v_entry_id UUID;
BEGIN
    IF v_uid IS NULL OR NOT EXISTS (
        SELECT 1 FROM public.admin_roles ar WHERE ar.user_id = v_uid AND ar.role = 'admin'
    ) THEN
        RAISE EXCEPTION 'Forbidden' USING ERRCODE = '42501';
    END IF;

    IF p_direction NOT IN ('deposit', 'withdraw') THEN
        RAISE EXCEPTION 'Jenis mutasi tabungan tidak valid' USING ERRCODE = '22023';
    END IF;

    IF p_amount <= 0 THEN
        RAISE EXCEPTION 'Nominal harus lebih dari 0' USING ERRCODE = '22023';
    END IF;

    SELECT EXISTS (
        SELECT 1
        FROM public.finance_savings_goals g
        WHERE g.id = p_goal_id
          AND g.owner_id = v_uid
          AND g.is_archived = false
        FOR SHARE
    ) INTO v_goal_exists;

    IF NOT v_goal_exists THEN
        RAISE EXCEPTION 'Target tabungan tidak ditemukan atau sudah diarsipkan' USING ERRCODE = '22023';
    END IF;

    -- Optional atomic inter-wallet transfer in the same transaction
    IF p_from_wallet_id IS NOT NULL OR p_to_wallet_id IS NOT NULL THEN
        IF p_from_wallet_id IS NULL OR p_to_wallet_id IS NULL THEN
            RAISE EXCEPTION 'Pilih dompet asal dan tujuan transfer' USING ERRCODE = '22023';
        END IF;

        v_transfer_id := public.finance_record_transfer_atomic(
            p_from_wallet_id,
            p_to_wallet_id,
            p_amount,
            COALESCE(p_entry_date, CURRENT_DATE),
            COALESCE(NULLIF(btrim(p_note), ''), 'Alokasi target tabungan')
        );
    END IF;

    INSERT INTO public.finance_savings_entries (
        owner_id, goal_id, transfer_id, direction, amount, note, entry_date
    )
    VALUES (
        v_uid,
        p_goal_id,
        v_transfer_id,
        p_direction,
        p_amount,
        COALESCE(btrim(p_note), ''),
        COALESCE(p_entry_date, CURRENT_DATE)
    )
    RETURNING id INTO v_entry_id;

    RETURN v_entry_id;
END;
$$;

REVOKE ALL ON FUNCTION public.finance_record_goal_entry_atomic(UUID, TEXT, BIGINT, DATE, TEXT, UUID, UUID) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.finance_record_goal_entry_atomic(UUID, TEXT, BIGINT, DATE, TEXT, UUID, UUID) TO authenticated;

-- ============================================================================
-- 5. Strict Privileges & Row Level Security (owner_id = auth.uid() AND admin_roles)
-- ============================================================================
REVOKE ALL ON public.finance_budgets FROM PUBLIC, anon;
REVOKE ALL ON public.finance_savings_goals FROM PUBLIC, anon;
REVOKE ALL ON public.finance_savings_entries FROM PUBLIC, anon;

GRANT SELECT, INSERT, UPDATE, DELETE ON public.finance_budgets TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.finance_savings_goals TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.finance_savings_entries TO authenticated;

ALTER TABLE public.finance_budgets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.finance_budgets FORCE ROW LEVEL SECURITY;

ALTER TABLE public.finance_savings_goals ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.finance_savings_goals FORCE ROW LEVEL SECURITY;

ALTER TABLE public.finance_savings_entries ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.finance_savings_entries FORCE ROW LEVEL SECURITY;

DO $$
DECLARE
    tbl TEXT;
    pol RECORD;
    plan_tables TEXT[] := ARRAY[
        'finance_budgets',
        'finance_savings_goals',
        'finance_savings_entries'
    ];
    admin_owner_check TEXT :=
        '(owner_id = auth.uid() AND EXISTS (SELECT 1 FROM public.admin_roles ar WHERE ar.user_id = auth.uid() AND ar.role = ''admin''))';
BEGIN
    FOREACH tbl IN ARRAY plan_tables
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

