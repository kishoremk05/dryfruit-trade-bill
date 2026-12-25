-- ============================================================================
-- 008: Hide HO Reports from Branch Manager role
-- ============================================================================

UPDATE public.profiles
SET permissions = jsonb_set(permissions, '{reports}', 'false'::jsonb, true)
WHERE role = 'branch_manager';
