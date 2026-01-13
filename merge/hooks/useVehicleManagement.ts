import { supabase } from "@/integrations/supabase/client";
import { useState, useCallback } from "react";
import { toast } from "sonner";
import { vehicleWorkflow, VehicleStatus, WorkflowResult } from "@/lib/workflowEngine";
import { handleError } from "@/lib/errorHandler";
import { createLogger } from "@/lib/activityLogger";

const logger = createLogger('vehicles');

interface Vehicle {
  make: string;
  model: string;
  year: number;
  plate_number: string;
  color?: string;
  vin?: string;
  chassis_number?: string;
  mileage?: number;
  odometer?: number;
  status?: VehicleStatus;
  daily_rate?: number;
  branch_id?: string;
  current_location?: string;
  fuel_type?: string;
  transmission?: string;
  seats?: number;
  categories?: string[];
  insurance_expiry_date?: string;
  license_expiry_date?: string;
  notes?: string;
}

interface VehicleFilters {
  status?: string;
  branch_id?: string;
  make?: string;
  available_only?: boolean;
}

export const useVehicleManagement = () => {
  const [loading, setLoading] = useState(false);

  const addVehicle = async (vehicle: Vehicle) => {
    try {
      setLoading(true);
      const { data, error } = await supabase.functions.invoke("manage-vehicle", {
        body: { action: "add", vehicle },
      });
      if (error) throw error;
      if (data.success) {
        await logger.create('vehicle', data.vehicle?.id, { plate_number: vehicle.plate_number });
        toast.success(data.message || "Vehicle added successfully");
        return data.vehicle;
      } else {
        toast.error(data.error || "Failed to add vehicle");
        return null;
      }
    } catch (error: unknown) {
      await handleError(error, 'vehicles', 'add_vehicle');
      toast.error(error instanceof Error ? error.message : "Failed to add vehicle");
      return null;
    } finally {
      setLoading(false);
    }
  };

  const updateVehicle = async (vehicleId: string, vehicle: Partial<Vehicle>) => {
    try {
      setLoading(true);
      const { data, error } = await supabase.functions.invoke("manage-vehicle", {
        body: { action: "update", vehicleId, vehicle },
      });
      if (error) throw error;
      if (data.success) {
        await logger.update('vehicle', vehicleId, vehicle);
        toast.success(data.message || "Vehicle updated successfully");
        return data.vehicle;
      } else {
        toast.error(data.error || "Failed to update vehicle");
        return null;
      }
    } catch (error: unknown) {
      await handleError(error, 'vehicles', 'update_vehicle');
      toast.error(error instanceof Error ? error.message : "Failed to update vehicle");
      return null;
    } finally {
      setLoading(false);
    }
  };

  const changeStatus = useCallback(async (
    vehicleId: string,
    fromStatus: VehicleStatus,
    toStatus: VehicleStatus,
    reason?: string
  ): Promise<WorkflowResult<VehicleStatus>> => {
    setLoading(true);
    try {
      const result = await vehicleWorkflow.executeTransition(
        { from: fromStatus, to: toStatus, entityId: vehicleId, entityType: 'vehicle', reason },
        async () => {
          const { error } = await supabase.from('vehicles').update({ status: toStatus }).eq('id', vehicleId);
          if (error) throw error;
        }
      );
      if (result.success) toast.success(`Vehicle status changed to ${toStatus}`);
      else toast.error(result.error || 'Failed to change status');
      return result;
    } finally {
      setLoading(false);
    }
  }, []);

  const sendToMaintenance = useCallback(async (
    vehicleId: string,
    currentStatus: VehicleStatus,
    note?: string
  ): Promise<WorkflowResult<VehicleStatus>> => {
    const result = await changeStatus(vehicleId, currentStatus, 'maintenance', note);
    if (result.success && note) {
      await supabase.from('vehicle_maintenance_log').insert({
        vehicle_id: vehicleId,
        note,
        status_change: `${currentStatus} → maintenance`,
      });
    }
    return result;
  }, [changeStatus]);

  const returnFromMaintenance = useCallback(async (
    vehicleId: string,
    note?: string
  ): Promise<WorkflowResult<VehicleStatus>> => {
    const result = await changeStatus(vehicleId, 'maintenance', 'available', note);
    if (result.success && note) {
      await supabase.from('vehicle_maintenance_log').insert({
        vehicle_id: vehicleId,
        note,
        status_change: 'maintenance → available',
      });
    }
    return result;
  }, [changeStatus]);

  const markAsSold = useCallback(async (
    vehicleId: string,
    currentStatus: VehicleStatus,
    saleDetails?: { price?: number; buyer?: string; notes?: string }
  ): Promise<WorkflowResult<VehicleStatus>> => {
    setLoading(true);
    try {
      const result = await vehicleWorkflow.executeTransition(
        { from: currentStatus, to: 'sold', entityId: vehicleId, entityType: 'vehicle', metadata: saleDetails },
        async () => {
          const { error } = await supabase.from('vehicles').update({
            status: 'sold',
            sale_date: new Date().toISOString(),
            sale_price: saleDetails?.price,
            sold_to: saleDetails?.buyer,
            sale_notes: saleDetails?.notes,
          }).eq('id', vehicleId);
          if (error) throw error;
        }
      );
      if (result.success) toast.success('Vehicle marked as sold');
      else toast.error(result.error || 'Failed to mark as sold');
      return result;
    } finally {
      setLoading(false);
    }
  }, []);

  const updateVehicleStatus = async (vehicleId: string, newStatus: VehicleStatus) => {
    try {
      setLoading(true);
      const { data, error } = await supabase.functions.invoke("manage-vehicle", {
        body: { action: "update_status", vehicleId, newStatus },
      });
      if (error) throw error;
      if (data.success) {
        await logger.update('vehicle', vehicleId, { status: newStatus });
        toast.success(data.message || "Status updated successfully");
        return data.vehicle;
      } else {
        toast.error(data.error || "Failed to update status");
        return null;
      }
    } catch (error: unknown) {
      await handleError(error, 'vehicles', 'update_status');
      toast.error(error instanceof Error ? error.message : "Failed to update status");
      return null;
    } finally {
      setLoading(false);
    }
  };

  const getVehicle = async (vehicleId: string) => {
    try {
      setLoading(true);
      const { data, error } = await supabase.functions.invoke("manage-vehicle", {
        body: { action: "get", vehicleId },
      });
      if (error) throw error;
      return data.vehicle;
    } catch (error: unknown) {
      await handleError(error, 'vehicles', 'get_vehicle');
      toast.error(error instanceof Error ? error.message : "Failed to fetch vehicle");
      return null;
    } finally {
      setLoading(false);
    }
  };

  const listVehicles = async (filters?: VehicleFilters) => {
    try {
      setLoading(true);
      const { data, error } = await supabase.functions.invoke("manage-vehicle", {
        body: { action: "list", filters },
      });
      if (error) throw error;
      return data.vehicles || [];
    } catch (error: unknown) {
      await handleError(error, 'vehicles', 'list_vehicles');
      toast.error(error instanceof Error ? error.message : "Failed to fetch vehicles");
      return [];
    } finally {
      setLoading(false);
    }
  };

  const deleteVehicle = async (vehicleId: string) => {
    try {
      setLoading(true);
      const { data, error } = await supabase.functions.invoke("manage-vehicle", {
        body: { action: "delete", vehicleId },
      });
      if (error) throw error;
      if (data.success) {
        await logger.delete('vehicle', vehicleId, {});
        toast.success(data.message || "Vehicle removed successfully");
        return true;
      } else {
        toast.error(data.error || "Failed to remove vehicle");
        return false;
      }
    } catch (error: unknown) {
      await handleError(error, 'vehicles', 'delete_vehicle');
      toast.error(error instanceof Error ? error.message : "Failed to remove vehicle");
      return false;
    } finally {
      setLoading(false);
    }
  };

  const getAllowedTransitions = useCallback((currentStatus: VehicleStatus) => {
    return vehicleWorkflow.getAllowedTransitions(currentStatus);
  }, []);

  return {
    addVehicle,
    updateVehicle,
    updateVehicleStatus,
    changeStatus,
    sendToMaintenance,
    returnFromMaintenance,
    markAsSold,
    getVehicle,
    listVehicles,
    deleteVehicle,
    getAllowedTransitions,
    canTransition: vehicleWorkflow.canTransition,
    loading,
  };
};
