-- Add missing summary fields to rentals table
ALTER TABLE public.rentals 
ADD COLUMN IF NOT EXISTS summary_fines numeric DEFAULT 0,
ADD COLUMN IF NOT EXISTS summary_vat numeric DEFAULT 0;

-- Update get_rental_financial_summary to include all fields
CREATE OR REPLACE FUNCTION public.get_rental_financial_summary(p_rental_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  v_rental record;
  v_total_charges numeric;
  v_subtotal numeric;
  v_vat numeric;
  v_total_paid numeric;
  v_deposit_taken numeric;
  v_deposit_refunded numeric;
  v_deposit_balance numeric;
  v_outstanding numeric;
BEGIN
  -- Get rental with summary fields
  SELECT * INTO v_rental FROM rentals WHERE id = p_rental_id;
  
  IF v_rental IS NULL THEN
    RAISE EXCEPTION 'Rental not found';
  END IF;

  -- Calculate subtotal from summary fields (before VAT)
  v_subtotal := COALESCE(v_rental.summary_base_rent, 0) 
              + COALESCE(v_rental.summary_late_fee, 0)
              + COALESCE(v_rental.summary_extra_km, 0)
              + COALESCE(v_rental.summary_fuel_charge, 0)
              + COALESCE(v_rental.summary_damage_charge, 0)
              + COALESCE(v_rental.summary_fines, 0)
              + COALESCE(v_rental.summary_other_charges, 0);

  -- VAT calculation (use stored or calculate 5%)
  v_vat := COALESCE(v_rental.summary_vat, v_subtotal * 0.05);
  
  -- Total charges
  v_total_charges := v_subtotal + v_vat;

  -- If no summary yet, use total_amount
  IF v_subtotal = 0 THEN
    v_total_charges := COALESCE(v_rental.total_amount, 0);
    v_subtotal := v_total_charges / 1.05; -- reverse VAT
    v_vat := v_total_charges - v_subtotal;
  END IF;

  -- Sum all payments
  SELECT COALESCE(SUM(amount), 0) INTO v_total_paid
  FROM rental_payments
  WHERE rental_id = p_rental_id AND (is_refund IS NULL OR is_refund = false);

  -- Get deposit balances
  v_deposit_taken := COALESCE(v_rental.deposit_taken, 0);
  v_deposit_refunded := COALESCE(v_rental.deposit_refunded, 0);
  v_deposit_balance := v_deposit_taken - v_deposit_refunded;

  -- Calculate outstanding (deposit can cover charges)
  v_outstanding := v_total_charges - v_total_paid;

  RETURN jsonb_build_object(
    'rental_id', p_rental_id,
    'rental_number', v_rental.rental_number,
    'status', v_rental.status,
    'charges', jsonb_build_object(
      'base_rent', COALESCE(v_rental.summary_base_rent, 0),
      'extra_days', COALESCE(v_rental.summary_late_fee, 0),
      'extra_km', COALESCE(v_rental.summary_extra_km, 0),
      'fuel_charge', COALESCE(v_rental.summary_fuel_charge, 0),
      'damage_charge', COALESCE(v_rental.summary_damage_charge, 0),
      'fines', COALESCE(v_rental.summary_fines, 0),
      'other_charges', COALESCE(v_rental.summary_other_charges, 0),
      'subtotal', v_subtotal,
      'vat', v_vat,
      'total', v_total_charges
    ),
    'payments', jsonb_build_object(
      'total_paid', v_total_paid,
      'paid_amount', COALESCE(v_rental.paid_amount, 0)
    ),
    'deposit', jsonb_build_object(
      'expected', COALESCE(v_rental.deposit_amount, 0),
      'taken', v_deposit_taken,
      'refunded', v_deposit_refunded,
      'balance', v_deposit_balance
    ),
    'outstanding', v_outstanding,
    'final_status', CASE 
      WHEN v_rental.status = 'closed' AND v_outstanding <= 0 THEN 'CLOSED'
      WHEN v_outstanding < 0 THEN 'REFUND_DUE'
      WHEN v_outstanding > 0 THEN 'OUTSTANDING'
      ELSE 'SETTLED'
    END,
    'can_close', v_outstanding <= 0
  );
END;
$function$;