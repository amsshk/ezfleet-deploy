/**
 * useAIService - React hook for AI operations
 * Wraps AI Orchestrator with React state management
 */

import { useState, useCallback } from 'react';
import { useToast } from '@/hooks/use-toast';
import { useSystemLogger } from '@/hooks/useSystemLogger';
import {
  aiOrchestrator,
  AIRequest,
  AIResponse,
  AIOperationType,
  chatAI,
  categorizeTransactions,
  detectFileType,
  fixImportData,
  analyzeEntity,
  generateContent,
  summarize,
} from '@/lib/aiOrchestrator';

interface UseAIServiceReturn {
  loading: boolean;
  error: string | null;
  // Core routing
  routeAI: <T = unknown>(request: AIRequest) => Promise<AIResponse<T>>;
  // Chat operations
  chat: (messages: Array<{ role: string; content: string }>) => Promise<AIResponse<string>>;
  streamChat: (
    messages: Array<{ role: string; content: string }>,
    onDelta: (text: string) => void
  ) => Promise<void>;
  // Import operations
  detectFile: (file: File) => Promise<AIResponse<unknown>>;
  fixData: (data: unknown[], importType: string, issues: unknown[]) => Promise<AIResponse<unknown>>;
  // Transaction operations
  categorize: (transactions: unknown[]) => Promise<AIResponse<unknown>>;
  // Analysis operations
  analyze: (entityType: string, entityId: string, query: string) => Promise<AIResponse<unknown>>;
  // Generation operations
  generate: (prompt: string, context?: Record<string, unknown>) => Promise<AIResponse<unknown>>;
  // Summarization operations
  summarizeText: (content: string, maxLength?: number) => Promise<AIResponse<unknown>>;
  // Clear error
  clearError: () => void;
}

export function useAIService(): UseAIServiceReturn {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { toast } = useToast();
  const { logError } = useSystemLogger({ module: 'ai' });

  const handleOperation = useCallback(
    async <T = unknown>(
      operation: () => Promise<AIResponse<T>>,
      operationType: AIOperationType
    ): Promise<AIResponse<T>> => {
      setLoading(true);
      setError(null);

      try {
        const result = await operation();

        if (!result.success && result.error) {
          setError(result.error);
          toast({
            title: 'AI Operation Failed',
            description: result.error,
            variant: 'destructive',
          });
        }

        return result;
      } catch (err) {
        const errorMessage = await logError(err, operationType);
        setError(errorMessage);
        toast({
          title: 'AI Error',
          description: errorMessage,
          variant: 'destructive',
        });
        return { success: false, error: errorMessage };
      } finally {
        setLoading(false);
      }
    },
    [toast, logError]
  );

  // Core routing
  const routeAI = useCallback(
    async <T = unknown>(request: AIRequest): Promise<AIResponse<T>> => {
      return handleOperation(() => aiOrchestrator.route<T>(request), request.type);
    },
    [handleOperation]
  );

  // Chat operations
  const chat = useCallback(
    async (messages: Array<{ role: string; content: string }>): Promise<AIResponse<string>> => {
      return handleOperation(() => chatAI(messages), 'chat');
    },
    [handleOperation]
  );

  const streamChat = useCallback(
    async (
      messages: Array<{ role: string; content: string }>,
      onDelta: (text: string) => void
    ): Promise<void> => {
      setLoading(true);
      setError(null);

      try {
        await aiOrchestrator.streamChat(messages, onDelta, () => {
          setLoading(false);
        });
      } catch (err) {
        const errorMessage = await logError(err, 'stream_chat');
        setError(errorMessage);
        toast({
          title: 'Stream Error',
          description: errorMessage,
          variant: 'destructive',
        });
        setLoading(false);
      }
    },
    [toast, logError]
  );

  // Import operations
  const detectFile = useCallback(
    async (file: File): Promise<AIResponse<unknown>> => {
      return handleOperation(() => detectFileType(file), 'detect');
    },
    [handleOperation]
  );

  const fixData = useCallback(
    async (data: unknown[], importType: string, issues: unknown[]): Promise<AIResponse<unknown>> => {
      return handleOperation(() => fixImportData(data, importType, issues), 'fix');
    },
    [handleOperation]
  );

  // Transaction operations
  const categorize = useCallback(
    async (transactions: unknown[]): Promise<AIResponse<unknown>> => {
      return handleOperation(() => categorizeTransactions(transactions), 'categorize');
    },
    [handleOperation]
  );

  // Analysis operations
  const analyze = useCallback(
    async (
      entityType: 'customer' | 'vehicle' | 'rental' | 'order' | 'transaction',
      entityId: string,
      query: string
    ): Promise<AIResponse<unknown>> => {
      return handleOperation(() => analyzeEntity(entityType, entityId, query), 'analyze');
    },
    [handleOperation]
  );

  // Generation operations
  const generate = useCallback(
    async (prompt: string, context?: Record<string, unknown>): Promise<AIResponse<unknown>> => {
      return handleOperation(() => generateContent(prompt, context), 'generate');
    },
    [handleOperation]
  );

  // Summarization operations
  const summarizeText = useCallback(
    async (content: string, maxLength?: number): Promise<AIResponse<unknown>> => {
      return handleOperation(() => summarize(content, maxLength), 'summarize');
    },
    [handleOperation]
  );

  // Clear error
  const clearError = useCallback(() => {
    setError(null);
  }, []);

  return {
    loading,
    error,
    routeAI,
    chat,
    streamChat,
    detectFile,
    fixData,
    categorize,
    analyze,
    generate,
    summarizeText,
    clearError,
  };
}
