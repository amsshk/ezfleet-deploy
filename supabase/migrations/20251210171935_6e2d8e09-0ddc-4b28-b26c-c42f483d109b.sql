-- Create rental status enum type for validation
DO $$ BEGIN
  CREATE TYPE public.rental_status AS ENUM (
    'draft', 'quote', 'reserved', 'checked_out', 'overdue', 'checked_in', 'closed', 'cancelled'
  );
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;

-- Create function to validate rental status transitions with role-based permissions
CREATE OR REPLACE FUNCTION public.validate_rental_status_transition(
  p_old_status text,
  p_new_status text,
  p_user_id uuid
)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_is_admin boolean;
  v_is_manager boolean;
  v_is_employee boolean;
  v_is_accountant boolean;
  v_is_valid_transition boolean := false;
BEGIN
  -- Get user roles
  v_is_admin := has_role(p_user_id, 'admin');
  v_is_manager := has_role(p_user_id, 'manager');
  v_is_employee := has_role(p_user_id, 'employee');
  v_is_accountant := has_role(p_user_id, 'accountant');

  -- Check if transition is valid based on state machine
  v_is_valid_transition := CASE
    -- draft can go to quote or cancelled
    WHEN p_old_status = 'draft' AND p_new_status IN ('quote', 'cancelled') THEN true
    -- quote can go to reserved or cancelled
    WHEN p_old_status = 'quote' AND p_new_status IN ('reserved', 'cancelled') THEN true
    -- reserved can go to checked_out or cancelled
    WHEN p_old_status = 'reserved' AND p_new_status IN ('checked_out', 'cancelled') THEN true
    -- checked_out can go to overdue or checked_in
    WHEN p_old_status = 'checked_out' AND p_new_status IN ('overdue', 'checked_in') THEN true
    -- overdue can go to checked_in
    WHEN p_old_status = 'overdue' AND p_new_status = 'checked_in' THEN true
    -- checked_in can go to closed
    WHEN p_old_status = 'checked_in' AND p_new_status = 'closed' THEN true
    ELSE false
  END;

  -- Admin can do any transition including cancel from any state
  IF v_is_admin THEN
    IF p_new_status = 'cancelled' THEN
      RETURN true; -- Admin override for cancellation
    END IF;
    RETURN v_is_valid_transition;
  END IF;

  -- Manager can do all transitions except re-opening closed
  IF v_is_manager THEN
    IF p_old_status = 'closed' THEN
      RETURN false; -- Cannot re-open closed
    END IF;
    IF p_new_status = 'cancelled' THEN
      RETURN true; -- Managers can cancel
    END IF;
    RETURN v_is_valid_transition;
  END IF;

  -- Accountant can only close (when money is settled)
  IF v_is_accountant THEN
    IF p_old_status = 'checked_in' AND p_new_status = 'closed' THEN
      RETURN true;
    END IF;
    RETURN false;
  END IF;

  -- Employee: only forward movement, no cancelling past checked_out
  IF v_is_employee THEN
    -- Cannot cancel after checked_out
    IF p_new_status = 'cancelled' AND p_old_status IN ('checked_out', 'overdue', 'checked_in') THEN
      RETURN false;
    END IF;
    -- Can only move forward (valid transitions that are forward)
    RETURN v_is_valid_transition;
  END IF;

  -- No role = no access
  RETURN false;
END;
$$;

-- Create trigger function to enforce status transitions
CREATE OR REPLACE FUNCTION public.enforce_rental_status_transition()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- Only check if status is changing
  IF OLD.status IS DISTINCT FROM NEW.status THEN
    -- Validate the transition
    IF NOT validate_rental_status_transition(
      COALESCE(OLD.status, 'draft'),
      NEW.status,
      auth.uid()
    ) THEN
      RAISE EXCEPTION 'Invalid status transition from % to % for your role', 
        COALESCE(OLD.status, 'draft'), NEW.status;
    END IF;
  END IF;
  
  RETURN NEW;
END;
$$;

-- Drop existing trigger if exists and create new one
DROP TRIGGER IF EXISTS enforce_rental_status ON rentals;

CREATE TRIGGER enforce_rental_status
  BEFORE UPDATE ON rentals
  FOR EACH ROW
  EXECUTE FUNCTION enforce_rental_status_transition();