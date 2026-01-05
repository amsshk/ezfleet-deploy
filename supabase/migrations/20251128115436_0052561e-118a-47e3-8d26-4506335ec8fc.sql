-- Create companies table
CREATE TABLE IF NOT EXISTS public.companies (
    id TEXT PRIMARY KEY,
    name_english TEXT,
    name_arabic TEXT,
    nationality TEXT,
    category TEXT,
    date_added TIMESTAMP WITH TIME ZONE DEFAULT now(),
    phone_primary TEXT,
    phone_secondary TEXT,
    trn TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Create staff table
CREATE TABLE IF NOT EXISTS public.staff (
    id TEXT PRIMARY KEY,
    name_english TEXT,
    name_arabic TEXT,
    nationality TEXT,
    category TEXT,
    status TEXT DEFAULT 'active',
    date_added TIMESTAMP WITH TIME ZONE DEFAULT now(),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Create blacklists table (separate from customer_blacklist)
CREATE TABLE IF NOT EXISTS public.blacklists (
    id SERIAL PRIMARY KEY,
    type TEXT,
    name TEXT,
    passport TEXT,
    driving_license TEXT,
    identity_card TEXT,
    reason TEXT,
    source TEXT,
    status TEXT DEFAULT 'active',
    date_added TIMESTAMP WITH TIME ZONE DEFAULT now(),
    author TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Create orders table (rental orders)
CREATE TABLE IF NOT EXISTS public.orders (
    id TEXT PRIMARY KEY,
    order_type TEXT,
    daily_rate NUMERIC,
    invoice_amount NUMERIC,
    discount NUMERIC DEFAULT 0,
    paid NUMERIC DEFAULT 0,
    remaining NUMERIC DEFAULT 0,
    advance_payment NUMERIC DEFAULT 0,
    security_deposit NUMERIC DEFAULT 0,
    amount NUMERIC,
    expiry_date DATE,
    reference TEXT,
    plate_no TEXT,
    make_model TEXT,
    name TEXT,
    mobile TEXT,
    nationality TEXT,
    status TEXT DEFAULT 'open',
    order_open_time TIMESTAMP WITH TIME ZONE,
    expected_return_date TIMESTAMP WITH TIME ZONE,
    return_location TEXT,
    follow_up_date TIMESTAMP WITH TIME ZONE,
    completed_on TIMESTAMP WITH TIME ZONE,
    completed_by TEXT,
    date_added TIMESTAMP WITH TIME ZONE DEFAULT now(),
    author TEXT,
    recent_note TEXT,
    number_of_days INTEGER,
    salesman TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Create invoices table
CREATE TABLE IF NOT EXISTS public.invoices (
    id TEXT PRIMARY KEY,
    name TEXT,
    mobile TEXT,
    description TEXT,
    amount NUMERIC,
    paid NUMERIC DEFAULT 0,
    remaining NUMERIC DEFAULT 0,
    remaining_rental NUMERIC DEFAULT 0,
    traffic_fines NUMERIC DEFAULT 0,
    security_deposit NUMERIC DEFAULT 0,
    taxable_amount NUMERIC DEFAULT 0,
    tax_amount NUMERIC DEFAULT 0,
    invoice_status TEXT DEFAULT 'pending',
    due_date TIMESTAMP WITH TIME ZONE,
    follow_up_date TIMESTAMP WITH TIME ZONE,
    invoice_date TIMESTAMP WITH TIME ZONE,
    date_added TIMESTAMP WITH TIME ZONE DEFAULT now(),
    author TEXT,
    recent_note TEXT,
    vehicle_details TEXT,
    salesman TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Create vendors table
CREATE TABLE IF NOT EXISTS public.vendors (
    id TEXT PRIMARY KEY,
    business_name TEXT,
    trn TEXT,
    category TEXT,
    date_added TIMESTAMP WITH TIME ZONE DEFAULT now(),
    author TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Enable RLS on all new tables
ALTER TABLE public.companies ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.staff ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.blacklists ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.invoices ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.vendors ENABLE ROW LEVEL SECURITY;

-- RLS Policies for companies
CREATE POLICY "Admins can manage companies"
ON public.companies
FOR ALL
TO authenticated
USING (has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Staff can view companies"
ON public.companies
FOR SELECT
TO authenticated
USING (
  has_role(auth.uid(), 'admin'::app_role) OR 
  has_role(auth.uid(), 'manager'::app_role) OR 
  has_role(auth.uid(), 'employee'::app_role)
);

-- RLS Policies for staff
CREATE POLICY "Admins can manage staff"
ON public.staff
FOR ALL
TO authenticated
USING (has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Staff can view staff records"
ON public.staff
FOR SELECT
TO authenticated
USING (
  has_role(auth.uid(), 'admin'::app_role) OR 
  has_role(auth.uid(), 'manager'::app_role) OR 
  has_role(auth.uid(), 'employee'::app_role)
);

-- RLS Policies for blacklists
CREATE POLICY "Admins and managers can manage blacklists"
ON public.blacklists
FOR ALL
TO authenticated
USING (
  has_role(auth.uid(), 'admin'::app_role) OR 
  has_role(auth.uid(), 'manager'::app_role)
);

CREATE POLICY "Staff can view blacklists"
ON public.blacklists
FOR SELECT
TO authenticated
USING (
  has_role(auth.uid(), 'admin'::app_role) OR 
  has_role(auth.uid(), 'manager'::app_role) OR 
  has_role(auth.uid(), 'employee'::app_role)
);

-- RLS Policies for orders
CREATE POLICY "Admins and managers can manage orders"
ON public.orders
FOR ALL
TO authenticated
USING (
  has_role(auth.uid(), 'admin'::app_role) OR 
  has_role(auth.uid(), 'manager'::app_role)
);

CREATE POLICY "Staff can view orders"
ON public.orders
FOR SELECT
TO authenticated
USING (
  has_role(auth.uid(), 'admin'::app_role) OR 
  has_role(auth.uid(), 'manager'::app_role) OR 
  has_role(auth.uid(), 'employee'::app_role)
);

-- RLS Policies for invoices
CREATE POLICY "Admins and accountants can manage invoices"
ON public.invoices
FOR ALL
TO authenticated
USING (
  has_role(auth.uid(), 'admin'::app_role) OR 
  has_role(auth.uid(), 'accountant'::app_role)
);

CREATE POLICY "Staff can view invoices"
ON public.invoices
FOR SELECT
TO authenticated
USING (
  has_role(auth.uid(), 'admin'::app_role) OR 
  has_role(auth.uid(), 'manager'::app_role) OR 
  has_role(auth.uid(), 'accountant'::app_role) OR 
  has_role(auth.uid(), 'employee'::app_role)
);

-- RLS Policies for vendors
CREATE POLICY "Admins can manage vendors"
ON public.vendors
FOR ALL
TO authenticated
USING (has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Staff can view vendors"
ON public.vendors
FOR SELECT
TO authenticated
USING (
  has_role(auth.uid(), 'admin'::app_role) OR 
  has_role(auth.uid(), 'manager'::app_role) OR 
  has_role(auth.uid(), 'accountant'::app_role) OR 
  has_role(auth.uid(), 'employee'::app_role)
);

-- Create updated_at triggers for all new tables
CREATE TRIGGER update_companies_updated_at
BEFORE UPDATE ON public.companies
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_staff_updated_at
BEFORE UPDATE ON public.staff
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_blacklists_updated_at
BEFORE UPDATE ON public.blacklists
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_orders_updated_at
BEFORE UPDATE ON public.orders
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_invoices_updated_at
BEFORE UPDATE ON public.invoices
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_vendors_updated_at
BEFORE UPDATE ON public.vendors
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();