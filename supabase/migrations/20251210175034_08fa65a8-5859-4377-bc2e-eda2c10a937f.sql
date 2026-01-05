-- Create trigger to enforce rental status transitions
CREATE TRIGGER enforce_rental_status_transition_trigger
  BEFORE UPDATE OF status ON public.rentals
  FOR EACH ROW
  EXECUTE FUNCTION public.enforce_rental_status_transition();