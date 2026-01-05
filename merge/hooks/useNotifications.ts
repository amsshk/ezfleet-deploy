import { useState, useCallback } from "react";
import { toast } from "sonner";
import {
  sendNotification,
  sendRentalConfirmation,
  sendReturnReminder,
  sendOverdueNotification,
  sendPaymentReceipt,
  sendPaymentReminder,
  sendFineNotification,
  type NotificationPayload,
  type SendNotificationResult,
  type RentalDetails,
  type PaymentDetails,
  type FineDetails,
} from "@/lib/notifications";
import { useSystemLogger } from "./useSystemLogger";

export function useNotifications() {
  const [loading, setLoading] = useState(false);
  const { logError } = useSystemLogger({ module: "notifications" });

  const send = useCallback(
    async (payload: NotificationPayload): Promise<SendNotificationResult> => {
      setLoading(true);
      try {
        const result = await sendNotification(payload);
        
        if (result.success) {
          toast.success("Notification sent successfully");
        } else {
          toast.error(`Failed to send notification: ${result.errors.join(", ")}`);
        }
        
        return result;
      } catch (error) {
        const message = await logError(error, "send");
        toast.error(message);
        return {
          success: false,
          results: [],
          errors: [message],
        };
      } finally {
        setLoading(false);
      }
    },
    [logError]
  );

  const confirmRental = useCallback(
    async (
      customerEmail: string,
      customerName: string,
      rentalDetails: RentalDetails
    ): Promise<SendNotificationResult> => {
      setLoading(true);
      try {
        const result = await sendRentalConfirmation(customerEmail, customerName, rentalDetails);
        
        if (result.success) {
          toast.success("Rental confirmation sent");
        } else {
          toast.error("Failed to send confirmation");
        }
        
        return result;
      } catch (error) {
        const message = await logError(error, "confirmRental");
        toast.error(message);
        return { success: false, results: [], errors: [message] };
      } finally {
        setLoading(false);
      }
    },
    [logError]
  );

  const remindReturn = useCallback(
    async (
      customerEmail: string,
      customerName: string,
      customerPhone: string | undefined,
      rentalDetails: RentalDetails
    ): Promise<SendNotificationResult> => {
      setLoading(true);
      try {
        const result = await sendReturnReminder(customerEmail, customerName, customerPhone, rentalDetails);
        
        if (result.success) {
          toast.success("Return reminder sent");
        }
        
        return result;
      } catch (error) {
        const message = await logError(error, "remindReturn");
        toast.error(message);
        return { success: false, results: [], errors: [message] };
      } finally {
        setLoading(false);
      }
    },
    [logError]
  );

  const notifyOverdue = useCallback(
    async (
      customerEmail: string,
      customerName: string,
      customerPhone: string | undefined,
      rentalDetails: RentalDetails
    ): Promise<SendNotificationResult> => {
      setLoading(true);
      try {
        const result = await sendOverdueNotification(customerEmail, customerName, customerPhone, rentalDetails);
        
        if (result.success) {
          toast.success("Overdue notification sent");
        }
        
        return result;
      } catch (error) {
        const message = await logError(error, "notifyOverdue");
        toast.error(message);
        return { success: false, results: [], errors: [message] };
      } finally {
        setLoading(false);
      }
    },
    [logError]
  );

  const sendReceipt = useCallback(
    async (
      customerEmail: string,
      customerName: string,
      paymentDetails: PaymentDetails
    ): Promise<SendNotificationResult> => {
      setLoading(true);
      try {
        const result = await sendPaymentReceipt(customerEmail, customerName, paymentDetails);
        
        if (result.success) {
          toast.success("Payment receipt sent");
        }
        
        return result;
      } catch (error) {
        const message = await logError(error, "sendReceipt");
        toast.error(message);
        return { success: false, results: [], errors: [message] };
      } finally {
        setLoading(false);
      }
    },
    [logError]
  );

  const remindPayment = useCallback(
    async (
      customerEmail: string,
      customerName: string,
      customerPhone: string | undefined,
      paymentDetails: PaymentDetails
    ): Promise<SendNotificationResult> => {
      setLoading(true);
      try {
        const result = await sendPaymentReminder(customerEmail, customerName, customerPhone, paymentDetails);
        
        if (result.success) {
          toast.success("Payment reminder sent");
        }
        
        return result;
      } catch (error) {
        const message = await logError(error, "remindPayment");
        toast.error(message);
        return { success: false, results: [], errors: [message] };
      } finally {
        setLoading(false);
      }
    },
    [logError]
  );

  const notifyFine = useCallback(
    async (
      customerEmail: string,
      customerName: string,
      customerPhone: string | undefined,
      fineDetails: FineDetails
    ): Promise<SendNotificationResult> => {
      setLoading(true);
      try {
        const result = await sendFineNotification(customerEmail, customerName, customerPhone, fineDetails);
        
        if (result.success) {
          toast.success("Fine notification sent");
        }
        
        return result;
      } catch (error) {
        const message = await logError(error, "notifyFine");
        toast.error(message);
        return { success: false, results: [], errors: [message] };
      } finally {
        setLoading(false);
      }
    },
    [logError]
  );

  return {
    loading,
    send,
    confirmRental,
    remindReturn,
    notifyOverdue,
    sendReceipt,
    remindPayment,
    notifyFine,
  };
}

// Re-export types
export type {
  NotificationPayload,
  SendNotificationResult,
  RentalDetails,
  PaymentDetails,
  FineDetails,
  NotificationType,
  NotificationChannel,
} from "@/lib/notifications";
