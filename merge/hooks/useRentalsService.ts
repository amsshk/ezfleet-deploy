/**
 * USE RENTALS HOOK
 * React hook wrapper for RentalService with full workflow support
 */

import { useState, useCallback } from 'react';
import { toast } from 'sonner';
import { 
  RentalService, 
  type RentalFormData, 
  type RentalFilters,
  type CheckoutData,
  type CheckinData 
} from '@/services/rentals';
import type { RentalWithRelations } from '@/types/system';

export function useRentalsService() {
  const [loading, setLoading] = useState(false);
  const [rentals, setRentals] = useState<RentalWithRelations[]>([]);

  // ==========================================
  // LISTING & FETCHING
  // ==========================================

  const fetchRentals = useCallback(async (filters?: RentalFilters) => {
    setLoading(true);
    const result = await RentalService.list(filters);
    setLoading(false);

    if (result.success && result.data) {
      setRentals(result.data);
    } else if (result.error) {
      toast.error(result.error);
    }

    return result;
  }, []);

  const getRental = useCallback(async (id: string) => {
    setLoading(true);
    const result = await RentalService.get(id);
    setLoading(false);

    if (result.error) {
      toast.error(result.error);
    }

    return result;
  }, []);

  const getActiveRentals = useCallback(async () => {
    setLoading(true);
    const result = await RentalService.getActive();
    setLoading(false);

    if (result.success && result.data) {
      setRentals(result.data);
    } else if (result.error) {
      toast.error(result.error);
    }

    return result;
  }, []);

  const getOverdueRentals = useCallback(async () => {
    setLoading(true);
    const result = await RentalService.getOverdue();
    setLoading(false);

    if (result.error) {
      toast.error(result.error);
    }

    return result;
  }, []);

  // ==========================================
  // A. CREATE RESERVATION
  // ==========================================

  const checkAvailability = useCallback(async (vehicleId: string, pickupDate: string, returnDate: string) => {
    const result = await RentalService.checkAvailability(vehicleId, pickupDate, returnDate);
    return result;
  }, []);

  const resolvePricing = useCallback(async (vehicleId: string, branchId: string | null, customerType: string | null, rentalDays: number) => {
    const result = await RentalService.resolvePricing(vehicleId, branchId, customerType, rentalDays);
    return result;
  }, []);

  const createReservation = useCallback(async (data: RentalFormData) => {
    setLoading(true);
    const result = await RentalService.createReservation(data);
    setLoading(false);

    if (result.success) {
      toast.success('Reservation created successfully');
      await fetchRentals();
    } else if (result.error) {
      toast.error(result.error);
    }

    return result;
  }, [fetchRentals]);

  // Legacy alias
  const createRental = createReservation;

  // ==========================================
  // B. CHECK-OUT
  // ==========================================

  const checkOut = useCallback(async (rentalId: string, checkoutData: CheckoutData, depositData?: {
    amount: number;
    method: string;
    reference?: string;
  }) => {
    setLoading(true);
    const result = await RentalService.checkOut(rentalId, checkoutData, depositData);
    setLoading(false);

    if (result.success) {
      toast.success('Vehicle checked out successfully');
      setRentals(prev =>
        prev.map(r => r.id === rentalId ? { ...r, status: 'checked_out' } : r)
      );
    } else if (result.error) {
      toast.error(result.error);
    }

    return result;
  }, []);

  // ==========================================
  // C. IN RENTAL (Manual status update if needed)
  // ==========================================

  const markOverdue = useCallback(async () => {
    setLoading(true);
    const result = await RentalService.markOverdueRentals();
    setLoading(false);

    if (result.success) {
      toast.info(`${result.data} rentals marked as overdue`);
      await fetchRentals();
    } else if (result.error) {
      toast.error(result.error);
    }

    return result;
  }, [fetchRentals]);

  // ==========================================
  // D. CHECK-IN
  // ==========================================

  const checkIn = useCallback(async (rentalId: string, checkinData: CheckinData) => {
    setLoading(true);
    const result = await RentalService.checkIn(rentalId, checkinData);
    setLoading(false);

    if (result.success && result.data) {
      const { extraCharges } = result.data;
      if (extraCharges.totalExtraCharges > 0) {
        toast.info(`Extra charges: ${extraCharges.totalExtraCharges.toFixed(2)} AED`);
      }
      toast.success('Vehicle checked in successfully');
      setRentals(prev =>
        prev.map(r => r.id === rentalId ? { ...r, status: 'checked_in' } : r)
      );
    } else if (result.error) {
      toast.error(result.error);
    }

    return result;
  }, []);

  // ==========================================
  // E. CLOSE RENTAL
  // ==========================================

  const closeRental = useCallback(async (rentalId: string) => {
    setLoading(true);
    const result = await RentalService.close(rentalId);
    setLoading(false);

    if (result.success) {
      toast.success('Rental closed successfully');
      setRentals(prev =>
        prev.map(r => r.id === rentalId ? { ...r, status: 'closed' } : r)
      );
    } else if (result.error) {
      toast.error(result.error);
    }

    return result;
  }, []);

  // ==========================================
  // LEGACY METHODS
  // ==========================================

  const updateRental = useCallback(async (id: string, data: Partial<RentalFormData>) => {
    setLoading(true);
    const result = await RentalService.update(id, data);
    setLoading(false);

    if (result.success) {
      toast.success('Rental updated successfully');
      await fetchRentals();
    } else if (result.error) {
      toast.error(result.error);
    }

    return result;
  }, [fetchRentals]);

  const completeRental = useCallback(async (id: string) => {
    setLoading(true);
    const result = await RentalService.complete(id);
    setLoading(false);

    if (result.success) {
      toast.success('Rental completed successfully');
      setRentals(prev =>
        prev.map(r => r.id === id ? { ...r, status: 'closed' } : r)
      );
    } else if (result.error) {
      toast.error(result.error);
    }

    return result;
  }, []);

  const cancelRental = useCallback(async (id: string) => {
    setLoading(true);
    const result = await RentalService.cancel(id);
    setLoading(false);

    if (result.success) {
      toast.success('Rental cancelled successfully');
      setRentals(prev =>
        prev.map(r => r.id === id ? { ...r, status: 'cancelled' } : r)
      );
    } else if (result.error) {
      toast.error(result.error);
    }

    return result;
  }, []);

  const recordPayment = useCallback(async (rentalId: string, amount: number, method?: string) => {
    setLoading(true);
    const result = await RentalService.recordPayment(rentalId, amount, method);
    setLoading(false);

    if (result.success) {
      toast.success('Payment recorded successfully');
      await fetchRentals();
    } else if (result.error) {
      toast.error(result.error);
    }

    return result;
  }, [fetchRentals]);

  return {
    // State
    loading,
    rentals,

    // Listing
    fetchRentals,
    getRental,
    getActiveRentals,
    getOverdueRentals,

    // A. Reservation
    checkAvailability,
    resolvePricing,
    createReservation,
    createRental, // legacy alias

    // B. Check-out
    checkOut,

    // C. Overdue
    markOverdue,

    // D. Check-in
    checkIn,

    // E. Close
    closeRental,

    // Legacy methods
    updateRental,
    completeRental,
    cancelRental,
    recordPayment,
  };
}
