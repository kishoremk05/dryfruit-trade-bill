-- ============================================================================
-- 006: Fix Blocking Handover Defects (DEF-01 & DEF-02)
-- ============================================================================

-- DEF-01: Populate profiles.branch_id for all seeded users
UPDATE public.profiles
SET branch_id = (SELECT id FROM public.branches WHERE code = 'HO' LIMIT 1)
WHERE full_name LIKE '%HO Admin%' AND branch_id IS NULL;

UPDATE public.profiles
SET branch_id = (SELECT id FROM public.branches WHERE code = 'GKP' LIMIT 1)
WHERE full_name LIKE '%GKP%' AND branch_id IS NULL;

UPDATE public.profiles
SET branch_id = (SELECT id FROM public.branches WHERE code = 'KNP' LIMIT 1)
WHERE full_name LIKE '%KNP%' AND branch_id IS NULL;

UPDATE public.profiles
SET branch_id = (SELECT id FROM public.branches WHERE code = 'BNS' LIMIT 1)
WHERE full_name LIKE '%BNS%' AND branch_id IS NULL;

-- DEF-02: Restrict products INSERT/UPDATE to HO Admin only
DROP POLICY IF EXISTS "Authenticated insert products" ON public.products;
CREATE POLICY "HO admin insert products" ON public.products
  FOR INSERT TO authenticated
  WITH CHECK (public.is_ho_admin());

DROP POLICY IF EXISTS "Authenticated update products" ON public.products;
CREATE POLICY "HO admin update products" ON public.products
  FOR UPDATE TO authenticated
  USING (public.is_ho_admin())
  WITH CHECK (public.is_ho_admin());

-- Remove the 3 unauthorized SKUs created during QA testing
DELETE FROM public.products
WHERE sku IN ('QA-UNAUTH-UNDEFINED', 'QA-UNAUTH-OPR', 'QA-UNAUTH-ACC');
