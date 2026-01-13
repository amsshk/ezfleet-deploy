import { supabase } from '@/integrations/supabase/client';
import type { Json } from '@/integrations/supabase/types';

export type LogModule = 
  | 'auth'
  | 'customers'
  | 'vehicles'
  | 'rentals'
  | 'payments'
  | 'orders'
  | 'invoices'
  | 'fines'
  | 'blacklist'
  | 'imports'
  | 'settings'
  | 'branches'
  | 'users'
  | 'ai'
  | 'notifications'
  | 'system';

export type LogAction = 
  | 'login'
  | 'logout'
  | 'signup'
  | 'create'
  | 'read'
  | 'update'
  | 'delete'
  | 'import'
  | 'export'
  | 'approve'
  | 'reject'
  | 'cancel'
  | 'complete'
  | 'assign'
  | 'unassign'
  | 'generate'
  | 'send'
  | 'search'
  | 'filter'
  | 'switch_branch'
  | 'error'
  // AI-specific actions
  | 'request'
  | 'response'
  | 'stream_start'
  | 'stream_end';

export interface LogEntry {
  action: LogAction;
  module: LogModule;
  entity_type?: string;
  entity_id?: string;
  details?: Record<string, unknown>;
}

// Get browser info for logging
function getBrowserInfo(): { userAgent: string } {
  return {
    userAgent: typeof navigator !== 'undefined' ? navigator.userAgent : 'unknown',
  };
}

// Log activity to database
export async function logActivity(entry: LogEntry): Promise<void> {
  try {
    const { data: { user } } = await supabase.auth.getUser();
    const browserInfo = getBrowserInfo();

    await supabase.from('system_logs').insert([{
      user_id: user?.id || null,
      action: entry.action,
      module: entry.module,
      entity_type: entry.entity_type,
      entity_id: entry.entity_id,
      details: (entry.details || {}) as Json,
      user_agent: browserInfo.userAgent,
    }]);
  } catch (error) {
    // Don't throw if logging fails - just console log
    console.error('Failed to log activity:', error);
  }
}

// Create a logger for a specific module
export function createLogger(module: LogModule) {
  return {
    log: (action: LogAction, details?: Partial<Omit<LogEntry, 'action' | 'module'>>) =>
      logActivity({ action, module, ...details }),

    create: (entityType: string, entityId: string, details?: Record<string, unknown>) =>
      logActivity({ action: 'create', module, entity_type: entityType, entity_id: entityId, details }),

    update: (entityType: string, entityId: string, details?: Record<string, unknown>) =>
      logActivity({ action: 'update', module, entity_type: entityType, entity_id: entityId, details }),

    delete: (entityType: string, entityId: string, details?: Record<string, unknown>) =>
      logActivity({ action: 'delete', module, entity_type: entityType, entity_id: entityId, details }),

    read: (entityType: string, entityId?: string, details?: Record<string, unknown>) =>
      logActivity({ action: 'read', module, entity_type: entityType, entity_id: entityId, details }),

    search: (query: string, results?: number) =>
      logActivity({ action: 'search', module, details: { query, results } }),

    error: (errorMessage: string, details?: Record<string, unknown>) =>
      logActivity({ action: 'error', module, details: { error: errorMessage, ...details } }),
  };
}

// Pre-configured loggers for common modules
export const authLogger = createLogger('auth');
export const customersLogger = createLogger('customers');
export const vehiclesLogger = createLogger('vehicles');
export const rentalsLogger = createLogger('rentals');
export const paymentsLogger = createLogger('payments');
export const ordersLogger = createLogger('orders');
export const invoicesLogger = createLogger('invoices');
export const finesLogger = createLogger('fines');
export const blacklistLogger = createLogger('blacklist');
export const importsLogger = createLogger('imports');
export const settingsLogger = createLogger('settings');
export const branchesLogger = createLogger('branches');
export const usersLogger = createLogger('users');
export const aiLogger = createLogger('ai');
export const systemLogger = createLogger('system');
