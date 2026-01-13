/**
 * USE VEHICLES HOOK
 * React hook wrapper for VehicleService with loading state
 */

import { useState, useCallback } from 'react';
import { toast } from 'sonner';
import { VehicleService, type VehicleFormData, type VehicleFilters } from '@/services/vehicles';
import type { Vehicle, VehicleStatus } from '@/types/system';

export function useVehicles() {
  const [loading, setLoading] = useState(false);
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);

  const fetchVehicles = useCallback(async (filters?: VehicleFilters) => {
    setLoading(true);
    const result = await VehicleService.list(filters);
    setLoading(false);

    if (result.success && result.data) {
      setVehicles(result.data);
    } else if (result.error) {
      toast.error(result.error);
    }

    return result;
  }, []);

  const createVehicle = useCallback(async (data: VehicleFormData) => {
    setLoading(true);
    const result = await VehicleService.create(data);
    setLoading(false);

    if (result.success) {
      toast.success('Vehicle added successfully');
      // Refresh list
      await fetchVehicles();
    } else if (result.error) {
      toast.error(result.error);
    }

    return result;
  }, [fetchVehicles]);

  const updateVehicle = useCallback(async (id: string, data: Partial<VehicleFormData>) => {
    setLoading(true);
    const result = await VehicleService.update(id, data);
    setLoading(false);

    if (result.success) {
      toast.success('Vehicle updated successfully');
      // Update local state
      setVehicles(prev => 
        prev.map(v => v.id === id ? { ...v, ...result.data } : v)
      );
    } else if (result.error) {
      toast.error(result.error);
    }

    return result;
  }, []);

  const updateStatus = useCallback(async (id: string, status: VehicleStatus) => {
    setLoading(true);
    const result = await VehicleService.updateStatus(id, status);
    setLoading(false);

    if (result.success) {
      toast.success('Status updated successfully');
      // Update local state
      setVehicles(prev => 
        prev.map(v => v.id === id ? { ...v, status } : v)
      );
    } else if (result.error) {
      toast.error(result.error);
    }

    return result;
  }, []);

  const deleteVehicle = useCallback(async (id: string) => {
    setLoading(true);
    const result = await VehicleService.delete(id);
    setLoading(false);

    if (result.success) {
      toast.success('Vehicle removed successfully');
      // Update local state
      setVehicles(prev => prev.filter(v => v.id !== id));
    } else if (result.error) {
      toast.error(result.error);
    }

    return result;
  }, []);

  const getVehicle = useCallback(async (id: string) => {
    setLoading(true);
    const result = await VehicleService.get(id);
    setLoading(false);

    if (result.error) {
      toast.error(result.error);
    }

    return result;
  }, []);

  const getAvailableVehicles = useCallback(async (branchId?: string) => {
    setLoading(true);
    const result = await VehicleService.getAvailable(branchId);
    setLoading(false);

    if (result.error) {
      toast.error(result.error);
    }

    return result;
  }, []);

  const markAsSold = useCallback(async (id: string, saleDetails: { 
    sale_price: number; 
    sold_to: string; 
    sale_notes?: string 
  }) => {
    setLoading(true);
    const result = await VehicleService.markAsSold(id, saleDetails);
    setLoading(false);

    if (result.success) {
      toast.success('Vehicle marked as sold');
      // Update local state
      setVehicles(prev => 
        prev.map(v => v.id === id ? { ...v, ...result.data } : v)
      );
    } else if (result.error) {
      toast.error(result.error);
    }

    return result;
  }, []);

  return {
    loading,
    vehicles,
    fetchVehicles,
    createVehicle,
    updateVehicle,
    updateStatus,
    deleteVehicle,
    getVehicle,
    getAvailableVehicles,
    markAsSold,
  };
}
