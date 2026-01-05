import { useCallback } from 'react';
import { 
  logActivity, 
  createLogger, 
  LogModule, 
  LogAction,
  type LogEntry 
} from '@/lib/activityLogger';
import { 
  handleError, 
  getUserFriendlyMessage, 
  createErrorHandler,
  type ErrorSeverity 
} from '@/lib/errorHandler';

export interface UseSystemLoggerOptions {
  module: LogModule;
}

export function useSystemLogger(options: UseSystemLoggerOptions) {
  // Don't use useAuth to avoid circular dependency issues
  const logger = createLogger(options.module);
  const errorHandler = createErrorHandler(options.module);

  // Log an activity
  const log = useCallback(
    (action: LogAction, details?: Partial<Omit<LogEntry, 'action' | 'module'>>) => {
      return logger.log(action, details);
    },
    [logger]
  );

  // Log entity creation
  const logCreate = useCallback(
    (entityType: string, entityId: string, details?: Record<string, unknown>) => {
      return logger.create(entityType, entityId, details);
    },
    [logger]
  );

  // Log entity update
  const logUpdate = useCallback(
    (entityType: string, entityId: string, details?: Record<string, unknown>) => {
      return logger.update(entityType, entityId, details);
    },
    [logger]
  );

  // Log entity deletion
  const logDelete = useCallback(
    (entityType: string, entityId: string, details?: Record<string, unknown>) => {
      return logger.delete(entityType, entityId, details);
    },
    [logger]
  );

  // Log search
  const logSearch = useCallback(
    (query: string, results?: number) => {
      return logger.search(query, results);
    },
    [logger]
  );

  // Handle and log an error
  const logError = useCallback(
    async (error: Error | unknown, action?: string) => {
      await errorHandler.handle(error, action);
      return getUserFriendlyMessage(error);
    },
    [errorHandler]
  );

  // Get user-friendly error message
  const getErrorMessage = useCallback(
    (error: Error | unknown) => {
      return getUserFriendlyMessage(error);
    },
    []
  );

  // Wrap an async function with error handling
  const withErrorHandling = useCallback(
    <T extends (...args: unknown[]) => Promise<unknown>>(fn: T, action?: string) => {
      return errorHandler.wrap(fn, action);
    },
    [errorHandler]
  );

  return {
    log,
    logCreate,
    logUpdate,
    logDelete,
    logSearch,
    logError,
    getErrorMessage,
    withErrorHandling,
  };
}

// Re-export types for convenience
export type { LogModule, LogAction, LogEntry, ErrorSeverity };
