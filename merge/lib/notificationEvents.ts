import { supabase } from "@/integrations/supabase/client";
import {
  sendRentalConfirmation,
  sendReturnReminder,
  sendOverdueNotification,
  sendPaymentReceipt,
  type RentalDetails,
} from "./notifications";
import { logActivity } from "./activityLogger";

// ============================================================================
// EVENT-BASED NOTIFICATION TRIGGERS
// ============================================================================

export type NotificationEvent =
  | "rental.created"
  | "rental.started"
  | "rental.completed"
  | "rental.overdue"
  | "rental.return_soon"
  | "payment.received"
  | "payment.due"
  | "fine.created"
  | "customer.created";

interface EventPayload {
  entityType: string;
  entityId: string;
  data: Record<string, unknown>;
}

type EventHandler = (payload: EventPayload) => Promise<void>;

// ============================================================================
// EVENT HANDLERS
// ============================================================================

async function handleRentalCreated(payload: EventPayload): Promise<void> {
  const { data } = payload;
  const customerId = String(data.customer_id || "");
  const vehicleId = String(data.vehicle_id || "");
  
  // Fetch customer and vehicle details
  const [customerResult, vehicleResult] = await Promise.all([
    supabase.from("customer_profiles").select("*").eq("id", customerId).maybeSingle(),
    supabase.from("vehicles").select("*").eq("id", vehicleId).maybeSingle(),
  ]);

  if (!customerResult.data || !vehicleResult.data) {
    console.error("Missing customer or vehicle for rental notification");
    return;
  }

  const customer = customerResult.data;
  const vehicle = vehicleResult.data;

  if (!customer.email) {
    console.log("Customer has no email, skipping notification");
    return;
  }

  const rentalDetails: RentalDetails = {
    contractNumber: String(data.rental_number),
    vehicleMake: vehicle.make,
    vehicleModel: vehicle.model,
    plateNumber: vehicle.plate_number,
    startDate: String(data.pickup_date),
    endDate: String(data.expected_return),
    totalAmount: Number(data.total_amount) || 0,
    pickupLocation: vehicle.current_location || undefined,
  };

  await sendRentalConfirmation(customer.email, customer.name_en, rentalDetails);
}

async function handleReturnSoon(payload: EventPayload): Promise<void> {
  const { data } = payload;
  const customerId = String(data.customer_id || "");
  const vehicleId = String(data.vehicle_id || "");

  const [customerResult, vehicleResult] = await Promise.all([
    supabase.from("customer_profiles").select("*").eq("id", customerId).maybeSingle(),
    supabase.from("vehicles").select("*").eq("id", vehicleId).maybeSingle(),
  ]);

  if (!customerResult.data || !vehicleResult.data) return;

  const customer = customerResult.data;
  const vehicle = vehicleResult.data;

  if (!customer.email) return;

  const rentalDetails: RentalDetails = {
    contractNumber: String(data.rental_number),
    vehicleMake: vehicle.make,
    vehicleModel: vehicle.model,
    plateNumber: vehicle.plate_number,
    startDate: String(data.pickup_date),
    endDate: String(data.expected_return),
    totalAmount: Number(data.total_amount) || 0,
  };

  await sendReturnReminder(
    customer.email,
    customer.name_en,
    customer.mobile || undefined,
    rentalDetails
  );
}

async function handleRentalOverdue(payload: EventPayload): Promise<void> {
  const { data } = payload;
  const customerId = String(data.customer_id || "");
  const vehicleId = String(data.vehicle_id || "");

  const [customerResult, vehicleResult] = await Promise.all([
    supabase.from("customer_profiles").select("*").eq("id", customerId).maybeSingle(),
    supabase.from("vehicles").select("*").eq("id", vehicleId).maybeSingle(),
  ]);

  if (!customerResult.data || !vehicleResult.data) return;

  const customer = customerResult.data;
  const vehicle = vehicleResult.data;

  if (!customer.email) return;

  const rentalDetails: RentalDetails = {
    contractNumber: String(data.rental_number),
    vehicleMake: vehicle.make,
    vehicleModel: vehicle.model,
    plateNumber: vehicle.plate_number,
    startDate: String(data.pickup_date),
    endDate: String(data.expected_return),
    totalAmount: Number(data.total_amount) || 0,
  };

  await sendOverdueNotification(
    customer.email,
    customer.name_en,
    customer.mobile || undefined,
    rentalDetails
  );
}

async function handlePaymentReceived(payload: EventPayload): Promise<void> {
  const { data } = payload;
  const customerId = String(data.customer_id || "");

  // Fetch customer
  const { data: customer } = await supabase
    .from("customer_profiles")
    .select("*")
    .eq("id", customerId)
    .maybeSingle();

  if (!customer?.email) return;

  await sendPaymentReceipt(customer.email, customer.name_en, {
    amount: Number(data.amount),
    paymentReference: String(data.transaction_number || data.id),
    paymentDate: String(data.created_at),
  });
}

// ============================================================================
// EVENT REGISTRY
// ============================================================================

const EVENT_HANDLERS: Partial<Record<NotificationEvent, EventHandler>> = {
  "rental.created": handleRentalCreated,
  "rental.return_soon": handleReturnSoon,
  "rental.overdue": handleRentalOverdue,
  "payment.received": handlePaymentReceived,
};

// ============================================================================
// EVENT DISPATCHER
// ============================================================================

export async function dispatchNotificationEvent(
  event: NotificationEvent,
  payload: EventPayload
): Promise<void> {
  const handler = EVENT_HANDLERS[event];
  
  if (!handler) {
    console.log(`No handler for notification event: ${event}`);
    return;
  }

  try {
    await logActivity({
      action: "create",
      module: "notifications",
      entity_type: "event",
      entity_id: event,
      details: {
        event,
        entityType: payload.entityType,
        entityId: payload.entityId,
      },
    });

    await handler(payload);
  } catch (error) {
    console.error(`Error handling notification event ${event}:`, error);
  }
}

// ============================================================================
// SCHEDULED NOTIFICATION CHECKS
// ============================================================================

export async function checkUpcomingReturns(): Promise<void> {
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  const tomorrowStr = tomorrow.toISOString().split("T")[0];

  const { data: rentals } = await supabase
    .from("rentals")
    .select("*")
    .eq("status", "active")
    .gte("expected_return", tomorrowStr)
    .lte("expected_return", `${tomorrowStr}T23:59:59`);

  if (!rentals) return;

  for (const rental of rentals) {
    await dispatchNotificationEvent("rental.return_soon", {
      entityType: "rental",
      entityId: rental.id,
      data: rental,
    });
  }
}

export async function checkOverdueRentals(): Promise<void> {
  const today = new Date().toISOString().split("T")[0];

  const { data: rentals } = await supabase
    .from("rentals")
    .select("*")
    .eq("status", "active")
    .lt("expected_return", today);

  if (!rentals) return;

  for (const rental of rentals) {
    await dispatchNotificationEvent("rental.overdue", {
      entityType: "rental",
      entityId: rental.id,
      data: rental,
    });
  }
}
