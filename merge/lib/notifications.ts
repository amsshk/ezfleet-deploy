import { supabase } from "@/integrations/supabase/client";
import { handleError, getUserFriendlyMessage } from "./errorHandler";
import { logActivity } from "./activityLogger";

// ============================================================================
// NOTIFICATION TYPES
// ============================================================================

export type NotificationChannel = "email" | "sms" | "push" | "in_app";

export type NotificationType =
  | "rental_confirmation"
  | "rental_reminder"
  | "return_reminder"
  | "overdue_notification"
  | "payment_receipt"
  | "payment_reminder"
  | "contract_ready"
  | "vehicle_ready"
  | "fine_notification"
  | "welcome"
  | "account_update";

export interface RentalDetails {
  contractNumber: string;
  vehicleMake: string;
  vehicleModel: string;
  plateNumber: string;
  startDate: string;
  endDate: string;
  totalAmount: number;
  pickupLocation?: string;
}

export interface PaymentDetails {
  amount: number;
  paymentReference: string;
  paymentDate: string;
}

export interface FineDetails {
  fineNumber: string;
  amount: number;
  violationDate: string;
  description: string;
  dueDate?: string;
}

export interface NotificationPayload {
  type: NotificationType;
  channels: NotificationChannel[];
  customerEmail: string;
  customerName: string;
  customerPhone?: string;
  rentalDetails?: RentalDetails;
  paymentDetails?: PaymentDetails;
  fineDetails?: FineDetails;
  customMessage?: string;
  metadata?: Record<string, unknown>;
}

export interface NotificationResult {
  success: boolean;
  channel: NotificationChannel;
  messageId?: string;
  error?: string;
}

export interface SendNotificationResult {
  success: boolean;
  results: NotificationResult[];
  errors: string[];
}

// ============================================================================
// NOTIFICATION TEMPLATES
// ============================================================================

export const NOTIFICATION_TEMPLATES: Record<NotificationType, {
  subject: string;
  channels: NotificationChannel[];
  priority: "low" | "medium" | "high" | "urgent";
}> = {
  rental_confirmation: {
    subject: "Rental Confirmation",
    channels: ["email"],
    priority: "high",
  },
  rental_reminder: {
    subject: "Rental Reminder",
    channels: ["email", "sms"],
    priority: "medium",
  },
  return_reminder: {
    subject: "Return Reminder",
    channels: ["email", "sms"],
    priority: "high",
  },
  overdue_notification: {
    subject: "Overdue Notice",
    channels: ["email", "sms", "push"],
    priority: "urgent",
  },
  payment_receipt: {
    subject: "Payment Receipt",
    channels: ["email"],
    priority: "low",
  },
  payment_reminder: {
    subject: "Payment Reminder",
    channels: ["email", "sms"],
    priority: "high",
  },
  contract_ready: {
    subject: "Contract Ready",
    channels: ["email", "sms"],
    priority: "medium",
  },
  vehicle_ready: {
    subject: "Vehicle Ready for Pickup",
    channels: ["email", "sms"],
    priority: "high",
  },
  fine_notification: {
    subject: "Traffic Fine Notice",
    channels: ["email", "sms"],
    priority: "high",
  },
  welcome: {
    subject: "Welcome",
    channels: ["email"],
    priority: "low",
  },
  account_update: {
    subject: "Account Update",
    channels: ["email"],
    priority: "low",
  },
};

// ============================================================================
// NOTIFICATION SERVICE
// ============================================================================

async function sendEmail(payload: NotificationPayload): Promise<NotificationResult> {
  try {
    const { data, error } = await supabase.functions.invoke("send-rental-notification", {
      body: {
        type: payload.type,
        customerEmail: payload.customerEmail,
        customerName: payload.customerName,
        rentalDetails: payload.rentalDetails,
        paymentDetails: payload.paymentDetails,
      },
    });

    if (error) throw error;

    return {
      success: true,
      channel: "email",
      messageId: data?.data?.id,
    };
  } catch (error) {
    const message = getUserFriendlyMessage(error);
    return {
      success: false,
      channel: "email",
      error: message,
    };
  }
}

async function sendSMS(payload: NotificationPayload): Promise<NotificationResult> {
  // SMS integration placeholder - would integrate with Twilio, etc.
  console.log("SMS notification (placeholder):", payload.type, payload.customerPhone);
  
  return {
    success: true,
    channel: "sms",
    messageId: `sms-${Date.now()}`,
  };
}

async function sendPush(payload: NotificationPayload): Promise<NotificationResult> {
  // Push notification placeholder - would integrate with FCM, etc.
  console.log("Push notification (placeholder):", payload.type);
  
  return {
    success: true,
    channel: "push",
    messageId: `push-${Date.now()}`,
  };
}

async function sendInApp(payload: NotificationPayload): Promise<NotificationResult> {
  // In-app notification - could store in database for user to see
  console.log("In-app notification (placeholder):", payload.type);
  
  return {
    success: true,
    channel: "in_app",
    messageId: `inapp-${Date.now()}`,
  };
}

const CHANNEL_HANDLERS: Record<NotificationChannel, (payload: NotificationPayload) => Promise<NotificationResult>> = {
  email: sendEmail,
  sms: sendSMS,
  push: sendPush,
  in_app: sendInApp,
};

export async function sendNotification(payload: NotificationPayload): Promise<SendNotificationResult> {
  const results: NotificationResult[] = [];
  const errors: string[] = [];

  // Log the notification attempt
  await logActivity({
    action: "create",
    module: "notifications",
    entity_type: "notification",
    entity_id: payload.type,
    details: {
      type: payload.type,
      channels: payload.channels,
      customerEmail: payload.customerEmail,
    },
  });

  // Send through each requested channel in parallel
  const promises = payload.channels.map(async (channel) => {
    const handler = CHANNEL_HANDLERS[channel];
    if (!handler) {
      return {
        success: false,
        channel,
        error: `Unknown channel: ${channel}`,
      };
    }
    return handler(payload);
  });

  const channelResults = await Promise.all(promises);
  
  for (const result of channelResults) {
    results.push(result);
    if (!result.success && result.error) {
      errors.push(`${result.channel}: ${result.error}`);
    }
  }

  const overallSuccess = results.some((r) => r.success);

  if (!overallSuccess) {
    await handleError(
      new Error(errors.join("; ")),
      "notifications",
      "sendNotification"
    );
  }

  return {
    success: overallSuccess,
    results,
    errors,
  };
}

// ============================================================================
// CONVENIENCE FUNCTIONS
// ============================================================================

export async function sendRentalConfirmation(
  customerEmail: string,
  customerName: string,
  rentalDetails: RentalDetails
): Promise<SendNotificationResult> {
  return sendNotification({
    type: "rental_confirmation",
    channels: ["email"],
    customerEmail,
    customerName,
    rentalDetails,
  });
}

export async function sendReturnReminder(
  customerEmail: string,
  customerName: string,
  customerPhone: string | undefined,
  rentalDetails: RentalDetails
): Promise<SendNotificationResult> {
  const channels: NotificationChannel[] = ["email"];
  if (customerPhone) channels.push("sms");
  
  return sendNotification({
    type: "return_reminder",
    channels,
    customerEmail,
    customerName,
    customerPhone,
    rentalDetails,
  });
}

export async function sendOverdueNotification(
  customerEmail: string,
  customerName: string,
  customerPhone: string | undefined,
  rentalDetails: RentalDetails
): Promise<SendNotificationResult> {
  const channels: NotificationChannel[] = ["email", "push"];
  if (customerPhone) channels.push("sms");
  
  return sendNotification({
    type: "overdue_notification",
    channels,
    customerEmail,
    customerName,
    customerPhone,
    rentalDetails,
  });
}

export async function sendPaymentReceipt(
  customerEmail: string,
  customerName: string,
  paymentDetails: PaymentDetails
): Promise<SendNotificationResult> {
  return sendNotification({
    type: "payment_receipt",
    channels: ["email"],
    customerEmail,
    customerName,
    paymentDetails,
  });
}

export async function sendPaymentReminder(
  customerEmail: string,
  customerName: string,
  customerPhone: string | undefined,
  paymentDetails: PaymentDetails
): Promise<SendNotificationResult> {
  const channels: NotificationChannel[] = ["email"];
  if (customerPhone) channels.push("sms");
  
  return sendNotification({
    type: "payment_reminder",
    channels,
    customerEmail,
    customerName,
    customerPhone,
    paymentDetails,
  });
}

export async function sendFineNotification(
  customerEmail: string,
  customerName: string,
  customerPhone: string | undefined,
  fineDetails: FineDetails
): Promise<SendNotificationResult> {
  const channels: NotificationChannel[] = ["email"];
  if (customerPhone) channels.push("sms");
  
  return sendNotification({
    type: "fine_notification",
    channels,
    customerEmail,
    customerName,
    customerPhone,
    fineDetails,
  });
}
