import { supabase } from '@/integrations/supabase/client';
import type { Json } from '@/integrations/supabase/types';

export type ErrorSeverity = 'info' | 'warning' | 'error' | 'critical';

export interface SystemError {
  error_code?: string;
  error_message: string;
  error_stack?: string;
  module: string;
  action?: string;
  severity: ErrorSeverity;
  context?: Record<string, unknown>;
}

interface ErrorHandlerOptions {
  showToast?: boolean;
  rethrow?: boolean;
  retry?: boolean;
  retryCount?: number;
}

// Map of error codes to user-friendly messages
const ERROR_MESSAGES: Record<string, string> = {
  'AUTH_INVALID_CREDENTIALS': 'Invalid email or password',
  'AUTH_USER_NOT_FOUND': 'User not found',
  'AUTH_SESSION_EXPIRED': 'Your session has expired. Please log in again.',
  'PGRST116': 'Record not found',
  'PGRST301': 'You do not have permission to perform this action',
  '23505': 'This record already exists',
  '23503': 'Cannot delete this record because it is referenced by other data',
  'NETWORK_ERROR': 'Network error. Please check your connection.',
  'TIMEOUT': 'Request timed out. Please try again.',
};

// Categorize errors by type
function categorizeError(error: Error | unknown): { code: string; severity: ErrorSeverity } {
  if (!error) return { code: 'UNKNOWN', severity: 'error' };

  const errorMessage = error instanceof Error ? error.message : String(error);
  
  // Auth errors
  if (errorMessage.includes('Invalid login') || errorMessage.includes('invalid_credentials')) {
    return { code: 'AUTH_INVALID_CREDENTIALS', severity: 'warning' };
  }
  if (errorMessage.includes('session') || errorMessage.includes('JWT')) {
    return { code: 'AUTH_SESSION_EXPIRED', severity: 'warning' };
  }
  
  // Network errors
  if (errorMessage.includes('Failed to fetch') || errorMessage.includes('NetworkError')) {
    return { code: 'NETWORK_ERROR', severity: 'error' };
  }
  if (errorMessage.includes('timeout') || errorMessage.includes('Timeout')) {
    return { code: 'TIMEOUT', severity: 'warning' };
  }

  // Database errors
  if (errorMessage.includes('duplicate key') || errorMessage.includes('23505')) {
    return { code: '23505', severity: 'warning' };
  }
  if (errorMessage.includes('foreign key') || errorMessage.includes('23503')) {
    return { code: '23503', severity: 'warning' };
  }
  if (errorMessage.includes('permission denied') || errorMessage.includes('PGRST301')) {
    return { code: 'PGRST301', severity: 'error' };
  }

  return { code: 'UNKNOWN', severity: 'error' };
}

// Get user-friendly message
export function getUserFriendlyMessage(error: Error | unknown): string {
  const { code } = categorizeError(error);
  return ERROR_MESSAGES[code] || (error instanceof Error ? error.message : 'An unexpected error occurred');
}

// Log error to database
async function logErrorToDatabase(systemError: SystemError): Promise<void> {
  try {
    const { data: { user } } = await supabase.auth.getUser();
    
    await supabase.from('system_errors').insert([{
      user_id: user?.id || null,
      error_code: systemError.error_code,
      error_message: systemError.error_message,
      error_stack: systemError.error_stack,
      module: systemError.module,
      action: systemError.action,
      severity: systemError.severity,
      context: (systemError.context || {}) as Json,
    }]);
  } catch (logError) {
    // Don't throw if logging fails - just console log
    console.error('Failed to log error to database:', logError);
  }
}

// Main error handler
export async function handleError(
  error: Error | unknown,
  module: string,
  action?: string,
  options: ErrorHandlerOptions = {}
): Promise<void> {
  const { showToast = false, rethrow = false, retry = false, retryCount = 0 } = options;
  
  const { code, severity } = categorizeError(error);
  const errorMessage = error instanceof Error ? error.message : String(error);
  const errorStack = error instanceof Error ? error.stack : undefined;

  // Log to console in development
  console.error(`[${module}${action ? `/${action}` : ''}]`, error);

  // Log to database
  await logErrorToDatabase({
    error_code: code,
    error_message: errorMessage,
    error_stack: errorStack,
    module,
    action,
    severity,
    context: {
      retryCount,
      retry,
      timestamp: new Date().toISOString(),
    },
  });

  // Show toast if requested (caller handles this via return value)
  if (showToast) {
    // Return the friendly message for the caller to display
  }

  // Rethrow if requested
  if (rethrow) {
    throw error;
  }
}

// Create a wrapped async function that automatically handles errors
export function withErrorHandling<T extends (...args: unknown[]) => Promise<unknown>>(
  fn: T,
  module: string,
  action?: string,
  options?: ErrorHandlerOptions
): T {
  return (async (...args: Parameters<T>) => {
    try {
      return await fn(...args);
    } catch (error) {
      await handleError(error, module, action, options);
      throw error;
    }
  }) as T;
}

// Error boundary helper for React components
export function createErrorHandler(module: string) {
  return {
    handle: (error: Error | unknown, action?: string, options?: ErrorHandlerOptions) => 
      handleError(error, module, action, options),
    
    wrap: <T extends (...args: unknown[]) => Promise<unknown>>(fn: T, action?: string) =>
      withErrorHandling(fn, module, action),
    
    getMessage: (error: Error | unknown) => getUserFriendlyMessage(error),
  };
}
