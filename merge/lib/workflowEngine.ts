import { handleError } from './errorHandler';
import { createLogger, LogModule } from './activityLogger';

// Workflow states
export type RentalStatus = 
  | 'draft' 
  | 'quote' 
  | 'reserved' 
  | 'checked_out' 
  | 'overdue' 
  | 'checked_in' 
  | 'closed' 
  | 'cancelled';

export type VehicleStatus = 'available' | 'rented' | 'maintenance' | 'reserved' | 'sold';
export type PaymentStatus = 'pending' | 'completed' | 'failed' | 'refunded';
export type OrderStatus = 'open' | 'active' | 'completed' | 'cancelled' | 'late';
export type AppRole = 'admin' | 'manager' | 'employee' | 'accountant';

// Transition rules - Rental lifecycle state machine
const RENTAL_TRANSITIONS: Record<RentalStatus, RentalStatus[]> = {
  draft: ['quote', 'cancelled'],
  quote: ['reserved', 'checked_out', 'cancelled'], // Allow quote → checked_out (auto-reserve)
  reserved: ['checked_out', 'cancelled'],
  checked_out: ['overdue', 'checked_in'],
  overdue: ['checked_in'],
  checked_in: ['closed'],
  closed: [],
  cancelled: [],
};

// Role-based transition permissions
export function canUserTransition(
  from: RentalStatus,
  to: RentalStatus,
  role: AppRole
): boolean {
  const baseAllowed = RENTAL_TRANSITIONS[from]?.includes(to) ?? false;
  
  // Admin: all transitions + cancel override from any state
  if (role === 'admin') {
    return to === 'cancelled' || baseAllowed;
  }
  
  // Manager: all except re-open closed, can cancel
  if (role === 'manager') {
    if (from === 'closed') return false;
    if (to === 'cancelled') return true;
    return baseAllowed;
  }
  
  // Accountant: close only
  if (role === 'accountant') {
    return from === 'checked_in' && to === 'closed';
  }
  
  // Employee: forward only, no cancel after checked_out
  if (role === 'employee') {
    if (to === 'cancelled' && ['checked_out', 'overdue', 'checked_in'].includes(from)) {
      return false;
    }
    return baseAllowed || (to === 'cancelled' && ['draft', 'quote', 'reserved'].includes(from));
  }
  
  return false;
}

const VEHICLE_TRANSITIONS: Record<VehicleStatus, VehicleStatus[]> = {
  available: ['rented', 'maintenance', 'reserved', 'sold'],
  rented: ['available', 'maintenance'],
  maintenance: ['available'],
  reserved: ['rented', 'available'],
  sold: [],
};

const ORDER_TRANSITIONS: Record<OrderStatus, OrderStatus[]> = {
  open: ['active', 'cancelled'],
  active: ['completed', 'cancelled', 'late'],
  late: ['completed', 'cancelled'],
  completed: [],
  cancelled: [],
};

export interface WorkflowTransition<T extends string> {
  from: T;
  to: T;
  entityId: string;
  entityType: string;
  reason?: string;
  metadata?: Record<string, unknown>;
}

export interface WorkflowResult<T extends string> {
  success: boolean;
  previousStatus: T;
  newStatus: T;
  error?: string;
}

// Validate if transition is allowed
export function canTransition<T extends string>(
  transitions: Record<T, T[]>,
  from: T,
  to: T
): boolean {
  const allowed = transitions[from];
  return allowed?.includes(to) ?? false;
}

// Workflow engine factory
export function createWorkflowEngine<T extends string>(
  entityType: string,
  transitions: Record<T, T[]>,
  module: LogModule
) {
  const logger = createLogger(module);

  return {
    canTransition: (from: T, to: T) => canTransition(transitions, from, to),
    
    getAllowedTransitions: (from: T): T[] => transitions[from] ?? [],

    async executeTransition(
      transition: WorkflowTransition<T>,
      executor: () => Promise<void>
    ): Promise<WorkflowResult<T>> {
      const { from, to, entityId, reason, metadata } = transition;

      // Validate transition
      if (!canTransition(transitions, from, to)) {
        const error = `Invalid transition from ${from} to ${to} for ${entityType}`;
        await logger.log('error', {
          entity_type: entityType,
          entity_id: entityId,
          details: { error, from, to },
        });
        return { success: false, previousStatus: from, newStatus: from, error };
      }

      try {
        // Execute the transition
        await executor();

        // Log successful transition
        await logger.log('update', {
          entity_type: entityType,
          entity_id: entityId,
          details: {
            action: 'status_change',
            from,
            to,
            reason,
            ...metadata,
          },
        });

        return { success: true, previousStatus: from, newStatus: to };
      } catch (error) {
        await handleError(error, module, `${entityType}_transition`);
        return {
          success: false,
          previousStatus: from,
          newStatus: from,
          error: error instanceof Error ? error.message : 'Unknown error',
        };
      }
    },
  };
}

// Pre-configured workflow engines
export const rentalWorkflow = createWorkflowEngine<RentalStatus>(
  'rental',
  RENTAL_TRANSITIONS,
  'rentals'
);

export const vehicleWorkflow = createWorkflowEngine<VehicleStatus>(
  'vehicle',
  VEHICLE_TRANSITIONS,
  'vehicles'
);

export const orderWorkflow = createWorkflowEngine<OrderStatus>(
  'order',
  ORDER_TRANSITIONS,
  'orders'
);

// Composite workflows
export interface RentalLifecycleActions {
  startRental: (rentalId: string, vehicleId: string) => Promise<WorkflowResult<RentalStatus>>;
  completeRental: (rentalId: string, vehicleId: string) => Promise<WorkflowResult<RentalStatus>>;
  cancelRental: (rentalId: string, vehicleId: string, reason?: string) => Promise<WorkflowResult<RentalStatus>>;
  markLate: (rentalId: string) => Promise<WorkflowResult<RentalStatus>>;
}
