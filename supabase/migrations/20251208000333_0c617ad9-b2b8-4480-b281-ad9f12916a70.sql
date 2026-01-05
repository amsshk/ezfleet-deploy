-- Update commit_staging_to_production function to handle blacklists
CREATE OR REPLACE FUNCTION public.commit_staging_to_production(staging_table_name text, production_table_name text)
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'csv_staging'
AS $function$
DECLARE
  rows_affected integer := 0;
BEGIN
  CASE production_table_name
    WHEN 'customer_profiles' THEN
      INSERT INTO public.customer_profiles (id, name_en, name_ar, email, mobile, emirates_id, driving_license, nationality, gender, date_of_birth, license_expiry, type, ref_id, is_blacklisted, blacklist_reason, created_at, updated_at)
      SELECT id, name_en, name_ar, email, mobile, emirates_id, driving_license, nationality, gender, date_of_birth, license_expiry, type, ref_id, is_blacklisted, blacklist_reason, COALESCE(created_at, now()), now()
      FROM csv_staging.customer_profiles_staging
      ON CONFLICT (id) DO UPDATE SET
        name_en = EXCLUDED.name_en,
        name_ar = COALESCE(EXCLUDED.name_ar, customer_profiles.name_ar),
        email = COALESCE(EXCLUDED.email, customer_profiles.email),
        mobile = COALESCE(EXCLUDED.mobile, customer_profiles.mobile),
        emirates_id = COALESCE(EXCLUDED.emirates_id, customer_profiles.emirates_id),
        driving_license = COALESCE(EXCLUDED.driving_license, customer_profiles.driving_license),
        nationality = COALESCE(EXCLUDED.nationality, customer_profiles.nationality),
        updated_at = now();
      GET DIAGNOSTICS rows_affected = ROW_COUNT;

    WHEN 'vehicles' THEN
      INSERT INTO public.vehicles (id, plate_number, make, model, year, color, vin, chassis_number, fuel_type, transmission, seats, daily_rate, mileage, odometer, current_location, status, notes, reference_number, categories, branch_id, created_at, updated_at)
      SELECT id, plate_number, make, model, year, color, vin, chassis_number, fuel_type, transmission, seats, daily_rate, mileage, odometer, current_location, status, notes, reference_number, categories, branch_id, COALESCE(created_at, now()), now()
      FROM csv_staging.vehicles_staging
      ON CONFLICT (id) DO UPDATE SET
        plate_number = EXCLUDED.plate_number,
        make = EXCLUDED.make,
        model = EXCLUDED.model,
        year = EXCLUDED.year,
        color = COALESCE(EXCLUDED.color, vehicles.color),
        daily_rate = COALESCE(EXCLUDED.daily_rate, vehicles.daily_rate),
        status = COALESCE(EXCLUDED.status, vehicles.status),
        updated_at = now();
      GET DIAGNOSTICS rows_affected = ROW_COUNT;

    WHEN 'rentals' THEN
      INSERT INTO public.rentals (id, rental_number, vehicle_id, customer_id, pickup_date, expected_return, return_date, daily_rate, total_amount, deposit, paid_amount, status, notes, salesman, created_at)
      SELECT id, rental_number, vehicle_id, customer_id, pickup_date, expected_return, return_date, daily_rate, total_amount, deposit, paid_amount, status, notes, salesman, COALESCE(created_at, now())
      FROM csv_staging.rentals_staging
      ON CONFLICT (id) DO UPDATE SET
        status = COALESCE(EXCLUDED.status, rentals.status),
        return_date = COALESCE(EXCLUDED.return_date, rentals.return_date),
        paid_amount = COALESCE(EXCLUDED.paid_amount, rentals.paid_amount),
        notes = COALESCE(EXCLUDED.notes, rentals.notes);
      GET DIAGNOSTICS rows_affected = ROW_COUNT;

    WHEN 'bank_transactions' THEN
      INSERT INTO public.bank_transactions (id, transaction_date, description, amount, balance_after, reference_number, category, subcategory, merchant_name, notes, account_id, created_at, updated_at)
      SELECT id, transaction_date, description, amount, balance_after, reference_number, category, subcategory, merchant_name, notes, account_id, COALESCE(created_at, now()), now()
      FROM csv_staging.bank_transactions_staging
      ON CONFLICT (id) DO UPDATE SET
        category = COALESCE(EXCLUDED.category, bank_transactions.category),
        subcategory = COALESCE(EXCLUDED.subcategory, bank_transactions.subcategory),
        notes = COALESCE(EXCLUDED.notes, bank_transactions.notes),
        updated_at = now();
      GET DIAGNOSTICS rows_affected = ROW_COUNT;

    WHEN 'cashbox_transactions' THEN
      INSERT INTO public.cashbox_transactions (id, ref_id, description, direction, amount_in, amount_out, fees, payment_method, category, subcategory, transaction_date, date_added, author, notes, order_reference, customer_name, vehicle_info, created_at, updated_at)
      SELECT id, ref_id, description, direction, amount_in, amount_out, fees, payment_method, category, subcategory, transaction_date, date_added, author, notes, order_reference, customer_name, vehicle_info, COALESCE(created_at, now()), now()
      FROM csv_staging.cashbox_transactions_staging
      ON CONFLICT (ref_id) DO UPDATE SET
        description = COALESCE(EXCLUDED.description, cashbox_transactions.description),
        amount_in = COALESCE(EXCLUDED.amount_in, cashbox_transactions.amount_in),
        amount_out = COALESCE(EXCLUDED.amount_out, cashbox_transactions.amount_out),
        category = COALESCE(EXCLUDED.category, cashbox_transactions.category),
        updated_at = now();
      GET DIAGNOSTICS rows_affected = ROW_COUNT;

    WHEN 'staff' THEN
      INSERT INTO public.staff (id, name_english, name_arabic, nationality, category, status, date_added, created_at, updated_at)
      SELECT id, name_english, name_arabic, nationality, category, status, date_added, COALESCE(created_at, now()), now()
      FROM csv_staging.staff_staging
      ON CONFLICT (id) DO UPDATE SET
        name_english = COALESCE(EXCLUDED.name_english, staff.name_english),
        name_arabic = COALESCE(EXCLUDED.name_arabic, staff.name_arabic),
        status = COALESCE(EXCLUDED.status, staff.status),
        updated_at = now();
      GET DIAGNOSTICS rows_affected = ROW_COUNT;

    WHEN 'orders' THEN
      INSERT INTO public.orders (id, name, mobile, plate_no, make_model, daily_rate, amount, status, salesman, order_type, date_added, created_at, updated_at)
      SELECT id, name, mobile, plate_no, make_model, daily_rate, amount, status, salesman, order_type, date_added, COALESCE(created_at, now()), now()
      FROM csv_staging.orders_staging
      ON CONFLICT (id) DO UPDATE SET
        status = COALESCE(EXCLUDED.status, orders.status),
        amount = COALESCE(EXCLUDED.amount, orders.amount),
        updated_at = now();
      GET DIAGNOSTICS rows_affected = ROW_COUNT;

    WHEN 'invoices' THEN
      INSERT INTO public.invoices (id, name, mobile, amount, paid, remaining, invoice_status, salesman, date_added, created_at, updated_at)
      SELECT id, name, mobile, amount, paid, remaining, invoice_status, salesman, date_added, COALESCE(created_at, now()), now()
      FROM csv_staging.invoices_staging
      ON CONFLICT (id) DO UPDATE SET
        paid = COALESCE(EXCLUDED.paid, invoices.paid),
        remaining = COALESCE(EXCLUDED.remaining, invoices.remaining),
        invoice_status = COALESCE(EXCLUDED.invoice_status, invoices.invoice_status),
        updated_at = now();
      GET DIAGNOSTICS rows_affected = ROW_COUNT;

    WHEN 'rental_payments' THEN
      INSERT INTO public.rental_payments (id, rental_id, customer_id, amount, payment_method, notes, created_by, created_at)
      SELECT id, rental_id, customer_id, amount, payment_method, notes, created_by, COALESCE(created_at, now())
      FROM csv_staging.rental_payments_staging
      ON CONFLICT (id) DO NOTHING;
      GET DIAGNOSTICS rows_affected = ROW_COUNT;

    WHEN 'blacklists' THEN
      INSERT INTO public.blacklists (type, name, passport, driving_license, identity_card, reason, source, status, date_added, author, created_at, updated_at)
      SELECT type, name, passport, driving_license, identity_card, reason, source, COALESCE(status, 'active'), COALESCE(date_added, now()), author, COALESCE(created_at, now()), now()
      FROM csv_staging.blacklists_staging;
      GET DIAGNOSTICS rows_affected = ROW_COUNT;

    ELSE
      EXECUTE format(
        'INSERT INTO public.%I SELECT * FROM csv_staging.%I ON CONFLICT DO NOTHING',
        production_table_name,
        staging_table_name
      );
      GET DIAGNOSTICS rows_affected = ROW_COUNT;
  END CASE;
  
  EXECUTE format('TRUNCATE TABLE csv_staging.%I', staging_table_name);
  
  RETURN rows_affected;
END;
$function$;