-- ============================================================================
-- Complete Table Grants & Authenticated RLS Policies
-- Prevents "permission denied for table ..." across all ERP modules
-- ============================================================================

-- 1. Schema, Table, Sequence & Function Grants for authenticated users
-- (Note: DELETE is intentionally omitted so slips, bills & audit logs cannot be deleted)
GRANT USAGE ON SCHEMA public TO authenticated;
GRANT SELECT, INSERT, UPDATE ON ALL TABLES IN SCHEMA public TO authenticated;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO authenticated;
GRANT EXECUTE ON ALL FUNCTIONS IN SCHEMA public TO authenticated;

-- 2. Profiles: allow users to read their own profile and HO Admin to manage all
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Read own or HO all profiles" ON public.profiles;
CREATE POLICY "Read own or HO all profiles" ON public.profiles
  FOR SELECT TO authenticated
  USING (id = auth.uid() OR public.is_ho_admin());

DROP POLICY IF EXISTS "HO admin manage profiles" ON public.profiles;
CREATE POLICY "HO admin manage profiles" ON public.profiles
  FOR ALL TO authenticated
  USING (public.is_ho_admin())
  WITH CHECK (public.is_ho_admin());

-- 3. Branches: everyone authenticated can read; HO Admin can insert/update
DROP POLICY IF EXISTS "Authenticated read branches" ON public.branches;
CREATE POLICY "Authenticated read branches" ON public.branches
  FOR SELECT TO authenticated USING (true);

DROP POLICY IF EXISTS "HO admin insert branches" ON public.branches;
CREATE POLICY "HO admin insert branches" ON public.branches
  FOR INSERT TO authenticated WITH CHECK (public.is_ho_admin());

DROP POLICY IF EXISTS "HO admin update branches" ON public.branches;
CREATE POLICY "HO admin update branches" ON public.branches
  FOR UPDATE TO authenticated USING (public.is_ho_admin());

-- 4. Products: authenticated read, insert, update
ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Authenticated read products" ON public.products;
CREATE POLICY "Authenticated read products" ON public.products
  FOR SELECT TO authenticated USING (true);

DROP POLICY IF EXISTS "Authenticated insert products" ON public.products;
CREATE POLICY "Authenticated insert products" ON public.products
  FOR INSERT TO authenticated WITH CHECK (true);

DROP POLICY IF EXISTS "Authenticated update products" ON public.products;
CREATE POLICY "Authenticated update products" ON public.products
  FOR UPDATE TO authenticated USING (true);

-- 5. Customers: branch-scoped or HO Admin read/insert/update
ALTER TABLE public.customers ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Branch scoped read customers" ON public.customers;
CREATE POLICY "Branch scoped read customers" ON public.customers
  FOR SELECT TO authenticated
  USING (public.is_ho_admin() OR branch_id = public.get_my_branch_id());

DROP POLICY IF EXISTS "Branch scoped insert customers" ON public.customers;
CREATE POLICY "Branch scoped insert customers" ON public.customers
  FOR INSERT TO authenticated
  WITH CHECK (public.is_ho_admin() OR branch_id = public.get_my_branch_id());

DROP POLICY IF EXISTS "Branch scoped update customers" ON public.customers;
CREATE POLICY "Branch scoped update customers" ON public.customers
  FOR UPDATE TO authenticated
  USING (public.is_ho_admin() OR branch_id = public.get_my_branch_id());

-- 6. Inventory, Transfers, Slips, Bills, Payments, Ledgers & Audit Insert/Update
DROP POLICY IF EXISTS "Branch scoped write inventory" ON public.branch_inventory;
CREATE POLICY "Branch scoped write inventory" ON public.branch_inventory
  FOR ALL TO authenticated
  USING (public.is_ho_admin() OR branch_id = public.get_my_branch_id())
  WITH CHECK (public.is_ho_admin() OR branch_id = public.get_my_branch_id());

DROP POLICY IF EXISTS "Branch scoped insert transfers" ON public.stock_transfers;
CREATE POLICY "Branch scoped insert transfers" ON public.stock_transfers
  FOR INSERT TO authenticated
  WITH CHECK (public.is_ho_admin() OR from_branch_id = public.get_my_branch_id());

DROP POLICY IF EXISTS "Branch scoped update transfers" ON public.stock_transfers;
CREATE POLICY "Branch scoped update transfers" ON public.stock_transfers
  FOR UPDATE TO authenticated
  USING (public.is_ho_admin() OR to_branch_id = public.get_my_branch_id());

DROP POLICY IF EXISTS "Branch scoped insert slips" ON public.small_slips;
CREATE POLICY "Branch scoped insert slips" ON public.small_slips
  FOR INSERT TO authenticated
  WITH CHECK (public.is_ho_admin() OR branch_id = public.get_my_branch_id());

DROP POLICY IF EXISTS "Branch scoped insert bills" ON public.final_bills;
CREATE POLICY "Branch scoped insert bills" ON public.final_bills
  FOR INSERT TO authenticated
  WITH CHECK (public.is_ho_admin() OR branch_id = public.get_my_branch_id());

DROP POLICY IF EXISTS "Branch scoped insert payments" ON public.payments;
CREATE POLICY "Branch scoped insert payments" ON public.payments
  FOR INSERT TO authenticated
  WITH CHECK (public.is_ho_admin() OR branch_id = public.get_my_branch_id());

DROP POLICY IF EXISTS "Authenticated insert audit logs" ON public.audit_logs;
CREATE POLICY "Authenticated insert audit logs" ON public.audit_logs
  FOR INSERT TO authenticated WITH CHECK (true);
