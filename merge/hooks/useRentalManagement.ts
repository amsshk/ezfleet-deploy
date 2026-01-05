import { supabase } from "@/integrations/supabase/client";
import { useState, useCallback } from "react";
import { toast } from "sonner";
import { rentalWorkflow, RentalStatus, WorkflowResult } from "@/lib/workflowEngine";
import { handleError } from "@/lib/errorHandler";
import { createLogger } from "@/lib/activityLogger";

const logger = createLogger('rentals');

interface CreateRental {
  vehicle_id: string;
  customer_id: string;
  pickup_date: string;
  expected_return: string;
  daily_rate: number;
  deposit?: number;
  notes?: string;
  auto_calculate_price?: boolean;
  payment_method?: "cash" | "card" | "bank_transfer" | "online";
  payment_amount?: number;
}

interface RentalFilters {
  status?: string;
  vehicle_id?: string;
  customer_id?: string;
  date_from?: string;
  date_to?: string;
}

export const useRentalManagement = () => {
  const [loading, setLoading] = useState(false);

  const createRental = async (rental: CreateRental) => {
    try {
      setLoading(true);
      
      const { data, error } = await supabase.functions.invoke("manage-rental", {
        body: { action: "create", rental },
      });

      if (error) throw error;

      if (data.success) {
        await logger.create('rental', data.rental?.id, { ...rental });
        toast.success(data.message || "Rental created successfully");
        return data.rental;
      } else {
        toast.error(data.error || "Failed to create rental");
        return null;
      }
    } catch (error: unknown) {
      await handleError(error, 'rentals', 'create_rental');
      toast.error(error instanceof Error ? error.message : "Failed to create rental");
      return null;
    } finally {
      setLoading(false);
    }
  };

  const startRental = useCallback(async (
    rentalId: string,
    vehicleId: string,
    currentStatus: RentalStatus = 'reserved'
  ): Promise<WorkflowResult<RentalStatus>> => {
    setLoading(true);
    try {
      const result = await rentalWorkflow.executeTransition(
        { from: currentStatus, to: 'checked_out', entityId: rentalId, entityType: 'rental', metadata: { vehicleId } },
        async () => {
          const { error: rentalError } = await supabase.from('rentals').update({ status: 'checked_out' }).eq('id', rentalId);
          if (rentalError) throw rentalError;
          const { error: vehicleError } = await supabase.from('vehicles').update({ status: 'rented' }).eq('id', vehicleId);
          if (vehicleError) throw vehicleError;
        }
      );
      if (result.success) toast.success('Rental started');
      else toast.error(result.error || 'Failed to start rental');
      return result;
    } finally {
      setLoading(false);
    }
  }, []);

  const completeRental = async (rentalId: string, vehicleId?: string) => {
    try {
      setLoading(true);
      
      const { data, error } = await supabase.functions.invoke("manage-rental", {
        body: { action: "complete", rentalId },
      });

      if (error) throw error;

      if (data.success) {
        await logger.update('rental', rentalId, { status: 'completed' });
        toast.success(data.message || "Rental completed successfully");
        return data.rental;
      } else {
        toast.error(data.error || "Failed to complete rental");
        return null;
      }
    } catch (error: unknown) {
      await handleError(error, 'rentals', 'complete_rental');
      toast.error(error instanceof Error ? error.message : "Failed to complete rental");
      return null;
    } finally {
      setLoading(false);
    }
  };

  const cancelRental = async (rentalId: string, reason?: string) => {
    try {
      setLoading(true);
      
      const { data, error } = await supabase.functions.invoke("manage-rental", {
        body: { action: "cancel", rentalId },
      });

      if (error) throw error;

      if (data.success) {
        await logger.update('rental', rentalId, { status: 'cancelled', reason });
        toast.success(data.message || "Rental cancelled successfully");
        return data.rental;
      } else {
        toast.error(data.error || "Failed to cancel rental");
        return null;
      }
    } catch (error: unknown) {
      await handleError(error, 'rentals', 'cancel_rental');
      toast.error(error instanceof Error ? error.message : "Failed to cancel rental");
      return null;
    } finally {
      setLoading(false);
    }
  };

  const markLate = useCallback(async (rentalId: string): Promise<WorkflowResult<RentalStatus>> => {
    setLoading(true);
    try {
      const result = await rentalWorkflow.executeTransition(
        { from: 'checked_out', to: 'overdue', entityId: rentalId, entityType: 'rental' },
        async () => {
          const { error } = await supabase.from('rentals').update({ status: 'overdue' }).eq('id', rentalId);
          if (error) throw error;
        }
      );
      if (result.success) toast.warning('Rental marked as overdue');
      return result;
    } finally {
      setLoading(false);
    }
  }, []);

  const getRental = async (rentalId: string) => {
    try {
      setLoading(true);
      const { data, error } = await supabase.functions.invoke("manage-rental", {
        body: { action: "get", rentalId },
      });
      if (error) throw error;
      return data.rental;
    } catch (error: unknown) {
      await handleError(error, 'rentals', 'get_rental');
      toast.error(error instanceof Error ? error.message : "Failed to fetch rental");
      return null;
    } finally {
      setLoading(false);
    }
  };

  const listRentals = async (filters?: RentalFilters) => {
    try {
      setLoading(true);
      const { data, error } = await supabase.functions.invoke("manage-rental", {
        body: { action: "list", filters },
      });
      if (error) throw error;
      return data.rentals || [];
    } catch (error: unknown) {
      await handleError(error, 'rentals', 'list_rentals');
      toast.error(error instanceof Error ? error.message : "Failed to fetch rentals");
      return [];
    } finally {
      setLoading(false);
    }
  };

  const getAllowedTransitions = useCallback((currentStatus: RentalStatus) => {
    return rentalWorkflow.getAllowedTransitions(currentStatus);
  }, []);

  return {
    createRental,
    startRental,
    completeRental,
    cancelRental,
    markLate,
    getRental,
    listRentals,
    getAllowedTransitions,
    canTransition: rentalWorkflow.canTransition,
    loading,
  };
};
