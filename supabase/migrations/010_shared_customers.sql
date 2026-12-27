-- Make customers readable across all branches (shared customer directory)
DROP POLICY IF EXISTS "Branch scoped read customers" ON public.customers;
CREATE POLICY "Authenticated read all customers" ON public.customers
  FOR SELECT TO authenticated
  USING (true);
