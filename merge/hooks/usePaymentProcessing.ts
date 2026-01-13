import { supabase } from "@/integrations/supabase/client";
import { useState, useCallback } from "react";
import { toast } from "sonner";
import { handleError } from "@/lib/errorHandler";
import { createLogger } from "@/lib/activityLogger";

const logger = createLogger('payments');

export type PaymentMethod = 'cash' | 'card' | 'bank_transfer' | 'online' | 'cheque';
export type TransactionType = 'payment' | 'refund' | 'deposit' | 'invoice';

interface PaymentRequest {
  rentalId: string;
  amount: number;
  paymentMethod: PaymentMethod;
  customerId: string;
  notes?: string;
  transactionType?: TransactionType;
  invoiceId?: string;
}

interface PaymentResponse {
  success: boolean;
  payment: unknown;
  message: string;
}

export const usePaymentProcessing = () => {
  const [loading, setLoading] = useState(false);

  const processPayment = async (payment: PaymentRequest): Promise<PaymentResponse | null> => {
    try {
      setLoading(true);
      
      const { data, error } = await supabase.functions.invoke("process-payment", {
        body: payment,
      });

      if (error) throw error;

      if (data.success) {
        await logger.create('payment', data.payment?.id, {
          rentalId: payment.rentalId,
          amount: payment.amount,
          method: payment.paymentMethod,
          type: payment.transactionType || 'payment',
        });
        toast.success(`Payment of ${payment.amount} AED processed`);
      }

      return data;
    } catch (error: unknown) {
      await handleError(error, 'payments', 'process_payment');
      toast.error(error instanceof Error ? error.message : "Failed to process payment");
      return null;
    } finally {
      setLoading(false);
    }
  };

  const processRefund = useCallback(async (
    rentalId: string,
    customerId: string,
    amount: number,
    reason?: string,
    paymentMethod: PaymentMethod = 'cash'
  ): Promise<PaymentResponse | null> => {
    return processPayment({
      rentalId,
      customerId,
      amount,
      paymentMethod,
      transactionType: 'refund',
      notes: reason ? `Refund: ${reason}` : 'Refund',
    });
  }, []);

  const getPaymentHistory = useCallback(async (rentalId: string) => {
    try {
      const { data, error } = await supabase
        .from('rental_payments')
        .select('*')
        .eq('rental_id', rentalId)
        .order('created_at', { ascending: false });

      if (error) throw error;
      return data;
    } catch (error: unknown) {
      await handleError(error, 'payments', 'get_history');
      return [];
    }
  }, []);

  const getRentalBalance = useCallback(async (rentalId: string) => {
    try {
      const { data: rental, error } = await supabase
        .from('rentals')
        .select('total_amount, paid_amount, deposit_amount')
        .eq('id', rentalId)
        .single();

      if (error) throw error;

      const totalAmount = rental.total_amount || 0;
      const paidAmount = rental.paid_amount || 0;
      const deposit = rental.deposit_amount || 0;

      return {
        totalAmount,
        paidAmount,
        deposit,
        balance: totalAmount - paidAmount,
        isFullyPaid: paidAmount >= totalAmount,
      };
    } catch (error: unknown) {
      await handleError(error, 'payments', 'get_balance');
      return null;
    }
  }, []);

  return { 
    processPayment, 
    processRefund,
    getPaymentHistory,
    getRentalBalance,
    loading 
  };
};
