-- ========================================================
-- BURGER BHAU: SEPARATE LOCAL STORE DELIVERY METHOD MIGRATION
-- Distinguishes store-delivered local orders ('local_delivery')
-- from customer-arranged Rapido Parcel ('rapido').
-- ========================================================

DO $$ BEGIN
    IF EXISTS (SELECT 1 FROM pg_type WHERE typname = 'delivery_method_enum') THEN
        ALTER TYPE delivery_method_enum ADD VALUE IF NOT EXISTS 'local_delivery';
    END IF;
END $$;

DO $$
DECLARE
    constraint_name text;
BEGIN
    SELECT con.conname INTO constraint_name
    FROM pg_constraint con
    JOIN pg_class rel ON rel.oid = con.conrelid
    JOIN pg_namespace nsp ON nsp.oid = rel.relnamespace
    WHERE nsp.nspname = 'public'
      AND rel.relname = 'orders'
      AND con.contype = 'c'
      AND pg_get_constraintdef(con.oid) LIKE '%delivery_method%';

    IF constraint_name IS NOT NULL THEN
        EXECUTE format('ALTER TABLE public.orders DROP CONSTRAINT %I', constraint_name);
        ALTER TABLE public.orders
            ADD CONSTRAINT orders_delivery_method_check
            CHECK (delivery_method IN ('pickup', 'local_delivery', 'rapido', 'contact'));
    END IF;
END $$;
