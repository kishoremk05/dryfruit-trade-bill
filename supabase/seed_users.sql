-- ============================================================================
-- Seed Auth Users & Profiles for All 4 Roles in KishmishFlow ERP
-- Run this in Supabase SQL Editor AFTER 001_initial_schema.sql and seed.sql
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

DO $$
DECLARE
    v_ho_id UUID;
    v_gkp_id UUID;
    v_knp_id UUID;
    v_bns_id UUID;

    v_user_id UUID;
BEGIN
    SELECT id INTO v_ho_id  FROM public.branches WHERE code = 'HO';
    SELECT id INTO v_gkp_id FROM public.branches WHERE code = 'GKP';
    SELECT id INTO v_knp_id FROM public.branches WHERE code = 'KNP';
    SELECT id INTO v_bns_id FROM public.branches WHERE code = 'BNS';

    -- 1. HO Admin (Head Office - Full Access)
    IF NOT EXISTS (SELECT 1 FROM auth.users WHERE email = 'admin@kishmishflow.in') THEN
        v_user_id := gen_random_uuid();
        INSERT INTO auth.users (
            id, instance_id, aud, role, email, encrypted_password,
            email_confirmed_at, raw_app_meta_data, raw_user_meta_data, created_at, updated_at
        ) VALUES (
            v_user_id, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated',
            'admin@kishmishflow.in', crypt('Admin@1234', gen_salt('bf')),
            NOW(), '{"provider":"email","providers":["email"]}', '{"full_name":"Yogesh Mahajan (HO Admin)"}', NOW(), NOW()
        );
        INSERT INTO auth.identities (id, user_id, identity_data, provider, provider_id, last_sign_in_at, created_at, updated_at)
        VALUES (gen_random_uuid(), v_user_id, jsonb_build_object('sub', v_user_id::text, 'email', 'admin@kishmishflow.in'), 'email', v_user_id::text, NOW(), NOW(), NOW());
        INSERT INTO public.profiles (id, full_name, branch_id, role, permissions, is_active)
        VALUES (v_user_id, 'Yogesh Mahajan (HO Admin)', v_ho_id, 'ho_admin',
                '{"stock_transfer":true,"small_slip":true,"final_bill":true,"payments":true,"reports":true,"admin":true}'::jsonb, true);
    END IF;

    -- 2. Branch Manager (Gorakhpur Branch)
    IF NOT EXISTS (SELECT 1 FROM auth.users WHERE email = 'manager.gkp@kishmishflow.in') THEN
        v_user_id := gen_random_uuid();
        INSERT INTO auth.users (
            id, instance_id, aud, role, email, encrypted_password,
            email_confirmed_at, raw_app_meta_data, raw_user_meta_data, created_at, updated_at
        ) VALUES (
            v_user_id, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated',
            'manager.gkp@kishmishflow.in', crypt('Manager@1234', gen_salt('bf')),
            NOW(), '{"provider":"email","providers":["email"]}', '{"full_name":"Ramesh Verma (GKP Manager)"}', NOW(), NOW()
        );
        INSERT INTO auth.identities (id, user_id, identity_data, provider, provider_id, last_sign_in_at, created_at, updated_at)
        VALUES (gen_random_uuid(), v_user_id, jsonb_build_object('sub', v_user_id::text, 'email', 'manager.gkp@kishmishflow.in'), 'email', v_user_id::text, NOW(), NOW(), NOW());
        INSERT INTO public.profiles (id, full_name, branch_id, role, permissions, is_active)
        VALUES (v_user_id, 'Ramesh Verma (GKP Manager)', v_gkp_id, 'branch_manager',
                '{"stock_transfer":true,"small_slip":true,"final_bill":true,"payments":true,"reports":true,"admin":false}'::jsonb, true);
    END IF;

    -- 3. Billing Operator (Kanpur Branch)
    IF NOT EXISTS (SELECT 1 FROM auth.users WHERE email = 'billing.knp@kishmishflow.in') THEN
        v_user_id := gen_random_uuid();
        INSERT INTO auth.users (
            id, instance_id, aud, role, email, encrypted_password,
            email_confirmed_at, raw_app_meta_data, raw_user_meta_data, created_at, updated_at
        ) VALUES (
            v_user_id, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated',
            'billing.knp@kishmishflow.in', crypt('Billing@1234', gen_salt('bf')),
            NOW(), '{"provider":"email","providers":["email"]}', '{"full_name":"Suresh Tiwari (KNP Operator)"}', NOW(), NOW()
        );
        INSERT INTO auth.identities (id, user_id, identity_data, provider, provider_id, last_sign_in_at, created_at, updated_at)
        VALUES (gen_random_uuid(), v_user_id, jsonb_build_object('sub', v_user_id::text, 'email', 'billing.knp@kishmishflow.in'), 'email', v_user_id::text, NOW(), NOW(), NOW());
        INSERT INTO public.profiles (id, full_name, branch_id, role, permissions, is_active)
        VALUES (v_user_id, 'Suresh Tiwari (KNP Operator)', v_knp_id, 'billing_operator',
                '{"stock_transfer":false,"small_slip":true,"final_bill":true,"payments":true,"reports":false,"admin":false}'::jsonb, true);
    END IF;

    -- 4. Accountant (Banaras Branch)
    IF NOT EXISTS (SELECT 1 FROM auth.users WHERE email = 'accounts.bns@kishmishflow.in') THEN
        v_user_id := gen_random_uuid();
        INSERT INTO auth.users (
            id, instance_id, aud, role, email, encrypted_password,
            email_confirmed_at, raw_app_meta_data, raw_user_meta_data, created_at, updated_at
        ) VALUES (
            v_user_id, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated',
            'accounts.bns@kishmishflow.in', crypt('Accounts@1234', gen_salt('bf')),
            NOW(), '{"provider":"email","providers":["email"]}', '{"full_name":"Vikash Pandey (BNS Accountant)"}', NOW(), NOW()
        );
        INSERT INTO auth.identities (id, user_id, identity_data, provider, provider_id, last_sign_in_at, created_at, updated_at)
        VALUES (gen_random_uuid(), v_user_id, jsonb_build_object('sub', v_user_id::text, 'email', 'accounts.bns@kishmishflow.in'), 'email', v_user_id::text, NOW(), NOW(), NOW());
        INSERT INTO public.profiles (id, full_name, branch_id, role, permissions, is_active)
        VALUES (v_user_id, 'Vikash Pandey (BNS Accountant)', v_bns_id, 'accountant',
                '{"stock_transfer":false,"small_slip":false,"final_bill":true,"payments":true,"reports":true,"admin":false}'::jsonb, true);
    END IF;
END $$;

-- Fix NULL token columns that GoTrue requires as empty strings
UPDATE auth.users
SET confirmation_token = COALESCE(confirmation_token, ''),
    recovery_token = COALESCE(recovery_token, ''),
    email_change_token_new = COALESCE(email_change_token_new, ''),
    email_change = COALESCE(email_change, '')
WHERE email LIKE '%@kishmishflow.in';
