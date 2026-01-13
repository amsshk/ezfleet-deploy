import { supabase } from "@/integrations/supabase/client";
import { useState } from "react";
import { toast } from "sonner";

export interface RentalPayment {
  id: string;
  rental_id: string;
  customer_id: string;
  amount: number;
  payment_method?: string;
  notes?: string;
  created_at: string;
  created_by?: string;
}

export const useRentalPayments = () => {
  const [loading, setLoading] = useState(false);

  const recordPayment = async (payment: Omit<RentalPayment, 'id' | 'created_at'>) => {
    try {
      setLoading(true);

      // Insert payment
      const { data: paymentData, error: paymentError } = await supabase
        .from('rental_payments')
        .insert(payment)
        .select()
        .single();

      if (paymentError) throw paymentError;

      // Update rental paid_amount
      const { data: rental, error: rentalFetchError } = await supabase
        .from('rentals')
        .select('paid_amount')
        .eq('id', payment.rental_id)
        .single();

      if (rentalFetchError) throw rentalFetchError;

      const newPaidAmount = (rental.paid_amount || 0) + payment.amount;

      const { error: updateError } = await supabase
        .from('rentals')
        .update({ paid_amount: newPaidAmount })
        .eq('id', payment.rental_id);

      if (updateError) throw updateError;

      toast.success('Payment recorded successfully');
      return paymentData;
    } catch (error: any) {
      console.error('Error recording payment:', error);
      toast.error(error.message || 'Failed to record payment');
      return null;
    } finally {
      setLoading(false);
    }
  };

  const getPaymentsByRental = async (rentalId: string) => {
    try {
      setLoading(true);
      const { data, error } = await supabase
        .from('rental_payments')
        .select('*')
        .eq('rental_id', rentalId)
        .order('created_at', { ascending: false });

      if (error) throw error;
      return data || [];
    } catch (error: any) {
      console.error('Error fetching payments:', error);
      toast.error(error.message || 'Failed to fetch payments');
      return [];
    } finally {
      setLoading(false);
    }
  };

  const getAllPayments = async () => {
    try {
      setLoading(true);
      const { data, error } = await supabase
        .from('rental_payments')
        .select(`
          *,
          rental:rentals(*),
          customer:customer_profiles(*)
        `)
        .order('created_at', { ascending: false });

      if (error) throw error;
      return data || [];
    } catch (error: any) {
      console.error('Error fetching all payments:', error);
      toast.error(error.message || 'Failed to fetch payments');
      return [];
    } finally {
      setLoading(false);
    }
  };

  return {
    loading,
    recordPayment,
    getPaymentsByRental,
    getAllPayments,
  };
};
