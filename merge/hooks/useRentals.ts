import { supabase } from "@/integrations/supabase/client";
import { useState } from "react";
import { toast } from "sonner";

export interface Rental {
  id: string;
  rental_number: string;
  customer_id: string;
  vehicle_id: string;
  pickup_datetime_planned: string;
  return_datetime_actual?: string;
  return_datetime_planned: string;
  daily_rate: number;
  total_amount: number;
  paid_amount: number;
  deposit_amount: number;
  status: string;
  salesman?: string;
  notes_internal?: string;
  created_at: string;
  customer?: any;
  vehicle?: any;
}

interface RentalFilters {
  status?: string;
  vehicle_id?: string;
  customer_id?: string;
  date_from?: string;
  date_to?: string;
}

export const useRentals = () => {
  const [loading, setLoading] = useState(false);

  const createRental = async (rental: Omit<Rental, 'id' | 'created_at' | 'paid_amount'>) => {
    try {
      setLoading(true);
      const { data, error } = await supabase
        .from('rentals')
        .insert({ ...rental, paid_amount: 0 })
        .select()
        .single();

      if (error) throw error;

      // Update vehicle status
      await supabase
        .from('vehicles')
        .update({ status: 'rented' })
        .eq('id', rental.vehicle_id);

      toast.success('Rental created successfully');
      return data;
    } catch (error: any) {
      console.error('Error creating rental:', error);
      toast.error(error.message || 'Failed to create rental');
      return null;
    } finally {
      setLoading(false);
    }
  };

  const completeRental = async (rentalId: string) => {
    try {
      setLoading(true);
      const { data: rental, error: fetchError } = await supabase
        .from('rentals')
        .select('vehicle_id')
        .eq('id', rentalId)
        .single();

      if (fetchError) throw fetchError;

      const { data, error } = await supabase
        .from('rentals')
        .update({ status: 'closed', return_datetime_actual: new Date().toISOString() })
        .eq('id', rentalId)
        .select()
        .single();

      if (error) throw error;

      // Update vehicle status
      await supabase
        .from('vehicles')
        .update({ status: 'available' })
        .eq('id', rental.vehicle_id);

      toast.success('Rental completed successfully');
      return data;
    } catch (error: any) {
      console.error('Error completing rental:', error);
      toast.error(error.message || 'Failed to complete rental');
      return null;
    } finally {
      setLoading(false);
    }
  };

  const cancelRental = async (rentalId: string) => {
    try {
      setLoading(true);
      const { data: rental, error: fetchError } = await supabase
        .from('rentals')
        .select('vehicle_id')
        .eq('id', rentalId)
        .single();

      if (fetchError) throw fetchError;

      const { data, error } = await supabase
        .from('rentals')
        .update({ status: 'canceled' })
        .eq('id', rentalId)
        .select()
        .single();

      if (error) throw error;

      // Update vehicle status
      await supabase
        .from('vehicles')
        .update({ status: 'available' })
        .eq('id', rental.vehicle_id);

      toast.success('Rental cancelled successfully');
      return data;
    } catch (error: any) {
      console.error('Error cancelling rental:', error);
      toast.error(error.message || 'Failed to cancel rental');
      return null;
    } finally {
      setLoading(false);
    }
  };

  const getRental = async (rentalId: string) => {
    try {
      setLoading(true);
      const { data, error } = await supabase
        .from('rentals')
        .select(`
          *,
          customer:customer_profiles(*),
          vehicle:vehicles(*)
        `)
        .eq('id', rentalId)
        .single();

      if (error) throw error;
      return data;
    } catch (error: any) {
      console.error('Error fetching rental:', error);
      toast.error(error.message || 'Failed to fetch rental');
      return null;
    } finally {
      setLoading(false);
    }
  };

  const listRentals = async (filters?: RentalFilters) => {
    try {
      setLoading(true);
      let query = supabase
        .from('rentals')
        .select(`
          *,
          customer:customer_profiles(*),
          vehicle:vehicles(*)
        `);

      if (filters?.status) {
        query = query.eq('status', filters.status);
      }

      if (filters?.vehicle_id) {
        query = query.eq('vehicle_id', filters.vehicle_id);
      }

      if (filters?.customer_id) {
        query = query.eq('customer_id', filters.customer_id);
      }

      if (filters?.date_from) {
        query = query.gte('pickup_datetime_planned', filters.date_from);
      }

      if (filters?.date_to) {
        query = query.lte('return_datetime_planned', filters.date_to);
      }

      query = query.order('created_at', { ascending: false });

      const { data, error } = await query;

      if (error) throw error;
      return data || [];
    } catch (error: any) {
      console.error('Error listing rentals:', error);
      toast.error(error.message || 'Failed to list rentals');
      return [];
    } finally {
      setLoading(false);
    }
  };

  return {
    loading,
    createRental,
    completeRental,
    cancelRental,
    getRental,
    listRentals,
  };
};
