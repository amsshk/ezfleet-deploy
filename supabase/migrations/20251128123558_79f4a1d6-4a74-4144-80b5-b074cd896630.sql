-- 1. Create customer_profiles table (combines customers + companies)
CREATE TABLE IF NOT EXISTS public.customer_profiles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  ref_id TEXT UNIQUE,
  type TEXT CHECK (type IN ('individual','company')) DEFAULT 'individual',
  name_en TEXT NOT NULL,
  name_ar TEXT,
  mobile TEXT,
  email TEXT,
  nationality TEXT,
  emirates_id TEXT,
  driving_license TEXT,
  license_expiry DATE,
  date_of_birth DATE,
  gender TEXT,
  is_blacklisted BOOLEAN DEFAULT false,
  blacklist_reason TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- 2. Create rentals table (replaces contracts)
CREATE TABLE IF NOT EXISTS public.rentals (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  rental_number TEXT UNIQUE NOT NULL,
  customer_id UUID REFERENCES public.customer_profiles(id) ON DELETE CASCADE,
  vehicle_id UUID REFERENCES public.vehicles(id) ON DELETE CASCADE,
  pickup_date TIMESTAMP WITH TIME ZONE NOT NULL,
  return_date TIMESTAMP WITH TIME ZONE,
  expected_return TIMESTAMP WITH TIME ZONE NOT NULL,
  daily_rate NUMERIC(10,2),
  total_amount NUMERIC(12,2),
  paid_amount NUMERIC(12,2) DEFAULT 0,
  deposit NUMERIC(10,2) DEFAULT 0,
  status TEXT DEFAULT 'active',
  salesman TEXT,
  notes TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- 3. Create rental_payments table
CREATE TABLE IF NOT EXISTS public.rental_payments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  rental_id UUID REFERENCES public.rentals(id) ON DELETE CASCADE,
  customer_id UUID REFERENCES public.customer_profiles(id) ON DELETE CASCADE,
  amount NUMERIC(12,2) NOT NULL,
  payment_method TEXT,
  notes TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  created_by TEXT
);

-- 4. Migrate customers to customer_profiles (type='individual')
INSERT INTO public.customer_profiles (
  id, ref_id, type, name_en, name_ar, mobile, email, nationality,
  emirates_id, date_of_birth, gender, created_at, updated_at
)
SELECT 
  id,
  id_number as ref_id,
  'individual' as type,
  full_name as name_en,
  name_arabic as name_ar,
  phone as mobile,
  email,
  nationality,
  id_number as emirates_id,
  date_of_birth,
  gender,
  created_at,
  updated_at
FROM public.customers;

-- 5. Migrate companies to customer_profiles (type='company')
INSERT INTO public.customer_profiles (
  ref_id, type, name_en, name_ar, mobile, nationality, created_at, updated_at
)
SELECT 
  id as ref_id,
  'company' as type,
  COALESCE(name_english, name_arabic, 'Unknown') as name_en,
  name_arabic as name_ar,
  phone_primary as mobile,
  nationality,
  created_at,
  updated_at
FROM public.companies;

-- 6. Migrate contracts to rentals
INSERT INTO public.rentals (
  id, rental_number, customer_id, vehicle_id, pickup_date, return_date,
  expected_return, daily_rate, total_amount, paid_amount, deposit, status, notes, created_at
)
SELECT 
  c.id,
  c.contract_number as rental_number,
  cp.id as customer_id,
  c.vehicle_id,
  c.start_date as pickup_date,
  CASE WHEN c.status = 'closed' THEN c.closed_at ELSE NULL END as return_date,
  c.end_date as expected_return,
  c.daily_rate,
  c.total_amount,
  0 as paid_amount,
  c.deposit_amount as deposit,
  CASE 
    WHEN c.status = 'open' THEN 'active'
    WHEN c.status = 'closed' THEN 'completed'
    WHEN c.status = 'cancelled' THEN 'canceled'
    ELSE 'active'
  END as status,
  c.notes,
  c.created_at
FROM public.contracts c
LEFT JOIN public.customer_profiles cp ON (
  cp.email = c.customer_email OR cp.emirates_id = c.customer_id_number
)
WHERE cp.id IS NOT NULL;

-- 7. Migrate financial transactions to rental_payments
INSERT INTO public.rental_payments (
  rental_id, customer_id, amount, payment_method, notes, created_at, created_by
)
SELECT 
  r.id as rental_id,
  r.customer_id,
  ft.amount_in as amount,
  ft.payment_method,
  ft.description as notes,
  ft.created_at,
  ft.author as created_by
FROM public.financial_transactions ft
INNER JOIN public.rentals r ON ft.description ILIKE '%' || r.rental_number || '%'
WHERE ft.amount_in > 0;

-- 8. Update paid_amount in rentals based on payments
UPDATE public.rentals r
SET paid_amount = COALESCE((
  SELECT SUM(amount)
  FROM public.rental_payments rp
  WHERE rp.rental_id = r.id
), 0);

-- 9. Enable RLS
ALTER TABLE public.customer_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.rentals ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.rental_payments ENABLE ROW LEVEL SECURITY;

-- 10. RLS Policies for customer_profiles
CREATE POLICY "Admins can manage customer profiles"
  ON public.customer_profiles FOR ALL
  USING (has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Staff can view customer profiles"
  ON public.customer_profiles FOR SELECT
  USING (
    has_role(auth.uid(), 'admin'::app_role) OR
    has_role(auth.uid(), 'manager'::app_role) OR
    has_role(auth.uid(), 'employee'::app_role)
  );

-- 11. RLS Policies for rentals
CREATE POLICY "Admins and managers can manage rentals"
  ON public.rentals FOR ALL
  USING (
    has_role(auth.uid(), 'admin'::app_role) OR
    has_role(auth.uid(), 'manager'::app_role)
  );

CREATE POLICY "Staff can view rentals"
  ON public.rentals FOR SELECT
  USING (
    has_role(auth.uid(), 'admin'::app_role) OR
    has_role(auth.uid(), 'manager'::app_role) OR
    has_role(auth.uid(), 'employee'::app_role)
  );

-- 12. RLS Policies for rental_payments
CREATE POLICY "Admins and accountants can manage rental payments"
  ON public.rental_payments FOR ALL
  USING (
    has_role(auth.uid(), 'admin'::app_role) OR
    has_role(auth.uid(), 'accountant'::app_role)
  );

CREATE POLICY "Staff can view rental payments"
  ON public.rental_payments FOR SELECT
  USING (
    has_role(auth.uid(), 'admin'::app_role) OR
    has_role(auth.uid(), 'manager'::app_role) OR
    has_role(auth.uid(), 'accountant'::app_role)
  );

-- 13. Enable realtime
ALTER PUBLICATION supabase_realtime ADD TABLE public.customer_profiles;
ALTER PUBLICATION supabase_realtime ADD TABLE public.rentals;
ALTER PUBLICATION supabase_realtime ADD TABLE public.rental_payments;

-- 14. Create trigger for updated_at
CREATE TRIGGER update_customer_profiles_updated_at
  BEFORE UPDATE ON public.customer_profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

-- 15. Drop old tables after migration
DROP TABLE IF EXISTS public.contracts CASCADE;
DROP TABLE IF EXISTS public.financial_transactions CASCADE;
DROP TABLE IF EXISTS public.customers CASCADE;
DROP TABLE IF EXISTS public.companies CASCADE;