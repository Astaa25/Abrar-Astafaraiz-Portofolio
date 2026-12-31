-- Supabase Migration: 20270101010000_finance_advanced.sql
-- Module: Personal Finance Tracker — Tahap 3 (Lanjutan: Transaksi Berulang & Alokasi Dana)
-- Rules enforced:
--   1. RLS enabled & forced on all finance_* tables; SELECT/INSERT/UPDATE/DELETE require
--      owner_id = auth.uid() AND membership in public.admin_roles (role = 'admin').
--      Role `anon` has zero privileges and zero policies.
--   2. Composite foreign keys with (id, owner_id) prevent cross-owner references.
--   3. All nominal values stored as BIGINT Rupiah (> 0).
--   4. Atomic recurring execution via SECURITY INVOKER RPC (never bypasses RLS).

-- ============================================================================
-- 1. finance_recurring_templates (Jadwal Transaksi Berulang)
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.finance_recurring_templates (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    owner_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    wallet_id UUID NOT NULL,
    category_id UUID,
    title TEXT NOT NULL CHECK (char_length(btrim(title)) BETWEEN 1 AND 80),
    transaction_type TEXT NOT NULL CHECK (transaction_type IN ('income', 'expense')),
    amount BIGINT NOT NULL CHECK (amount > 0),
    frequency TEXT NOT NULL CHECK (frequency IN ('daily', 'weekly', 'monthly', 'yearly')),
    next_due_date DATE NOT NULL,
    last_executed_date DATE,
    is_active BOOLEAN NOT NULL DEFAULT true,
    note TEXT NOT NULL DEFAULT '' CHECK (char_length(note) <= 240),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT uq_finance_recurring_id_owner UNIQUE (id, owner_id),
    CONSTRAINT fk_finance_recurring_wallet_owner
        FOREIGN KEY (wallet_id, owner_id)
        REFERENCES public.finance_wallets (id, owner_id)
        ON DELETE RESTRICT,
    CONSTRAINT fk_finance_recurring_category_owner
        FOREIGN KEY (category_id, owner_id)
        REFERENCES public.finance_categories (id, owner_id)
        ON DELETE RESTRICT
);

CREATE INDEX IF NOT EXISTS idx_finance_recurring_owner_due
    ON public.finance_recurring_templates (owner_id, is_active, next_due_date ASC);

-- ============================================================================
-- 2. finance_allocation_rules (Pos Alokasi Dana, mis. 50/30/20 atau Custom)
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.finance_allocation_rules (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    owner_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    wallet_id UUID,
    name TEXT NOT NULL CHECK (char_length(btrim(name)) BETWEEN 1 AND 60),
    percentage INT NOT NULL CHECK (percentage BETWEEN 1 AND 100),
    color TEXT NOT NULL DEFAULT '#2B5400' CHECK (char_length(color) <= 24),
    note TEXT NOT NULL DEFAULT '' CHECK (char_length(note) <= 200),
    sort_order INT NOT NULL DEFAULT 0,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT uq_finance_allocation_id_owner UNIQUE (id, owner_id),
    CONSTRAINT uq_finance_allocation_owner_name UNIQUE (owner_id, name),
    CONSTRAINT fk_finance_allocation_wallet_owner
        FOREIGN KEY (wallet_id, owner_id)
        REFERENCES public.finance_wallets (id, owner_id)
        ON DELETE RESTRICT
);

CREATE INDEX IF NOT EXISTS idx_finance_allocation_owner_sort
    ON public.finance_allocation_rules (owner_id, sort_order ASC, created_at ASC);

-- ============================================================================
-- 3. Atomic Recurring Execution RPC (SECURITY INVOKER — runs under user session & RLS)
--    Creates a real finance_transactions row and advances next_due_date atomically.
-- ============================================================================
CREATE OR REPLACE FUNCTION public.finance_execute_recurring_atomic(
    p_recurring_id UUID,
    p_execution_date DATE DEFAULT NULL
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = public
AS $$
DECLARE
    v_uid UUID := auth.uid();
    v_tpl RECORD;
    v_tx_date DATE;
    v_next_due DATE;
    v_tx_id UUID;
BEGIN
    IF v_uid IS NULL OR NOT EXISTS (
        SELECT 1 FROM public.admin_roles ar WHERE ar.user_id = v_uid AND ar.role = 'admin'
    ) THEN
        RAISE EXCEPTION 'Forbidden' USING ERRCODE = '42501';
    END IF;

    SELECT *
    INTO v_tpl
    FROM public.finance_recurring_templates r
    WHERE r.id = p_recurring_id
      AND r.owner_id = v_uid
    FOR UPDATE;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Jadwal berulang tidak ditemukan' USING ERRCODE = '22023';
    END IF;

    v_tx_date := COALESCE(p_execution_date, v_tpl.next_due_date);

    v_next_due := CASE v_tpl.frequency
        WHEN 'daily' THEN (v_tpl.next_due_date + INTERVAL '1 day')::DATE
        WHEN 'weekly' THEN (v_tpl.next_due_date + INTERVAL '7 days')::DATE
        WHEN 'monthly' THEN (v_tpl.next_due_date + INTERVAL '1 month')::DATE
        WHEN 'yearly' THEN (v_tpl.next_due_date + INTERVAL '1 year')::DATE
        ELSE (v_tpl.next_due_date + INTERVAL '1 month')::DATE
    END;

    INSERT INTO public.finance_transactions (
        owner_id,
        wallet_id,
        category_id,
        transaction_type,
        amount,
        note,
        transaction_date
    )
    VALUES (
        v_uid,
        v_tpl.wallet_id,
        v_tpl.category_id,
        v_tpl.transaction_type,
        v_tpl.amount,
        CASE
            WHEN btrim(v_tpl.note) <> '' THEN v_tpl.title || ' — ' || btrim(v_tpl.note)
            ELSE v_tpl.title
        END,
        v_tx_date
    )
    RETURNING id INTO v_tx_id;

    UPDATE public.finance_recurring_templates
    SET next_due_date = v_next_due,
        last_executed_date = v_tx_date,
        updated_at = NOW()
    WHERE id = v_tpl.id
      AND owner_id = v_uid;

    RETURN v_tx_id;
END;
$$;

REVOKE ALL ON FUNCTION public.finance_execute_recurring_atomic(UUID, DATE) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.finance_execute_recurring_atomic(UUID, DATE) TO authenticated;

-- ============================================================================
-- 4. Strict Privileges & Row Level Security (owner_id = auth.uid() AND admin_roles)
-- ============================================================================
REVOKE ALL ON public.finance_recurring_templates FROM PUBLIC, anon;
REVOKE ALL ON public.finance_allocation_rules FROM PUBLIC, anon;

GRANT SELECT, INSERT, UPDATE, DELETE ON public.finance_recurring_templates TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.finance_allocation_rules TO authenticated;

ALTER TABLE public.finance_recurring_templates ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.finance_recurring_templates FORCE ROW LEVEL SECURITY;

ALTER TABLE public.finance_allocation_rules ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.finance_allocation_rules FORCE ROW LEVEL SECURITY;

DO $$
DECLARE
    tbl TEXT;
    pol RECORD;
    adv_tables TEXT[] := ARRAY[
        'finance_recurring_templates',
        'finance_allocation_rules'
    ];
    admin_owner_check TEXT :=
        '(owner_id = auth.uid() AND EXISTS (SELECT 1 FROM public.admin_roles ar WHERE ar.user_id = auth.uid() AND ar.role = ''admin''))';
BEGIN
    FOREACH tbl IN ARRAY adv_tables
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

