-- ========================================================
-- BURGER BHAU: GUEST CHECKOUT & KDD ORDER INTAKE MIGRATION
-- Allows unauthenticated pickup, rapido, and contact orders
-- via SECURITY DEFINER RPC while keeping local_delivery
-- strictly gated behind authenticated customer accounts.
-- ========================================================

-- 1. Add guest flag and ensure structured address columns exist on public.orders
ALTER TABLE public.orders
    ADD COLUMN IF NOT EXISTS is_guest BOOLEAN NOT NULL DEFAULT FALSE,
    ADD COLUMN IF NOT EXISTS house_flat TEXT DEFAULT '',
    ADD COLUMN IF NOT EXISTS area TEXT DEFAULT '',
    ADD COLUMN IF NOT EXISTS landmark TEXT DEFAULT '',
    ADD COLUMN IF NOT EXISTS city TEXT DEFAULT 'Rajkot',
    ADD COLUMN IF NOT EXISTS pincode TEXT DEFAULT '360004';

-- 2. Tighten direct INSERT RLS policies so local_delivery strictly requires auth.uid() IS NOT NULL
DROP POLICY IF EXISTS "Authenticated users can create orders" ON public.orders;
CREATE POLICY "Authenticated users can create orders"
    ON public.orders FOR INSERT
    WITH CHECK (
        auth.uid() IS NOT NULL
        AND customer_id = auth.uid()
        AND (
            delivery_method IN ('pickup', 'rapido', 'contact')
            OR (delivery_method = 'local_delivery' AND auth.uid() IS NOT NULL)
        )
    );

DROP POLICY IF EXISTS "Authenticated users can create order items" ON public.order_items;
CREATE POLICY "Authenticated users can create order items"
    ON public.order_items FOR INSERT
    WITH CHECK (
        auth.uid() IS NOT NULL
        AND EXISTS (
            SELECT 1 FROM public.orders
            WHERE orders.id = order_items.order_id
            AND (orders.customer_id = auth.uid() OR public.is_admin())
        )
    );

-- 3. SECURITY DEFINER RPC for guest KDD order creation (pickup / rapido / contact only)
CREATE OR REPLACE FUNCTION public.create_guest_checkout_order(
    p_customer_name TEXT,
    p_customer_phone TEXT,
    p_customer_address TEXT,
    p_house_flat TEXT DEFAULT '',
    p_area TEXT DEFAULT '',
    p_landmark TEXT DEFAULT '',
    p_city TEXT DEFAULT 'Rajkot',
    p_pincode TEXT DEFAULT '360004',
    p_delivery_method TEXT DEFAULT 'pickup',
    p_utr TEXT DEFAULT '',
    p_notes TEXT DEFAULT '',
    p_subtotal NUMERIC DEFAULT 0,
    p_delivery_charge NUMERIC DEFAULT 0,
    p_total NUMERIC DEFAULT 0,
    p_items JSONB DEFAULT '[]'::jsonb
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_order_id UUID;
    v_result JSONB;
BEGIN
    IF p_delivery_method NOT IN ('pickup', 'rapido', 'contact') THEN
        RAISE EXCEPTION 'Sign in is required for Burger Bhau Local Delivery.';
    END IF;

    IF COALESCE(TRIM(p_customer_name), '') = '' OR COALESCE(TRIM(p_customer_phone), '') = '' THEN
        RAISE EXCEPTION 'Customer name and mobile number are required.';
    END IF;

    IF COALESCE(TRIM(p_utr), '') = '' OR LENGTH(TRIM(p_utr)) < 4 THEN
        RAISE EXCEPTION 'A valid UPI UTR reference number is required.';
    END IF;

    IF p_items IS NULL OR jsonb_typeof(p_items) <> 'array' OR jsonb_array_length(p_items) = 0 THEN
        RAISE EXCEPTION 'Order must include at least one item.';
    END IF;

    IF p_subtotal < 0 OR p_delivery_charge < 0 OR p_total <= 0 THEN
        RAISE EXCEPTION 'Invalid order total.';
    END IF;

    INSERT INTO public.orders (
        customer_id,
        is_guest,
        customer_name,
        customer_phone,
        customer_address,
        house_flat,
        area,
        landmark,
        city,
        pincode,
        delivery_method,
        payment_status,
        status,
        utr,
        notes,
        subtotal,
        delivery_charge,
        total,
        created_at,
        updated_at
    ) VALUES (
        NULL,
        TRUE,
        TRIM(p_customer_name),
        TRIM(p_customer_phone),
        COALESCE(NULLIF(TRIM(p_customer_address), ''), 'Self Pickup at Counter, Burger Bhau Kothariya'),
        COALESCE(TRIM(p_house_flat), ''),
        COALESCE(TRIM(p_area), ''),
        COALESCE(TRIM(p_landmark), ''),
        COALESCE(NULLIF(TRIM(p_city), ''), 'Rajkot'),
        COALESCE(NULLIF(TRIM(p_pincode), ''), '360004'),
        p_delivery_method,
        'Pending',
        'Pending Payment Verification',
        TRIM(p_utr),
        COALESCE(TRIM(p_notes), ''),
        p_subtotal,
        COALESCE(p_delivery_charge, 0),
        p_total,
        NOW(),
        NOW()
    )
    RETURNING id INTO v_order_id;

    INSERT INTO public.order_items (
        order_id,
        product_id,
        name,
        quantity,
        price,
        variant_label,
        extras
    )
    SELECT
        v_order_id,
        COALESCE(elem->>'product_id', ''),
        COALESCE(elem->>'name', 'Menu Item'),
        GREATEST(1, COALESCE((elem->>'quantity')::INT, 1)),
        GREATEST(0, COALESCE((elem->>'price')::NUMERIC, 0)),
        COALESCE(elem->>'variant_label', ''),
        COALESCE(elem->'extras', '[]'::jsonb)
    FROM jsonb_array_elements(p_items) AS elem;

    SELECT to_jsonb(o.*) INTO v_result
    FROM public.orders o
    WHERE o.id = v_order_id;

    RETURN v_result;
END;
$$;

REVOKE ALL ON FUNCTION public.create_guest_checkout_order(
    TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, NUMERIC, NUMERIC, NUMERIC, JSONB
) FROM PUBLIC;

GRANT EXECUTE ON FUNCTION public.create_guest_checkout_order(
    TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, NUMERIC, NUMERIC, NUMERIC, JSONB
) TO anon, authenticated;
