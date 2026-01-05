/**
 * AI Orchestrator - Central routing for all AI operations
 * Part of Master Flow architecture
 */

import { supabase } from '@/integrations/supabase/client';
import { logActivity, createLogger } from './activityLogger';
import { handleError, getUserFriendlyMessage } from './errorHandler';

// AI Operation Types
export type AIOperationType = 
  | 'chat'
  | 'categorize'
  | 'detect'
  | 'fix'
  | 'analyze'
  | 'generate'
  | 'summarize';

// AI Request Interface
export interface AIRequest {
  type: AIOperationType;
  payload: Record<string, unknown>;
  context?: AIContext;
}

// AI Context - clean data from core entities
export interface AIContext {
  entityType?: 'customer' | 'vehicle' | 'rental' | 'order' | 'transaction';
  entityId?: string;
  entityData?: Record<string, unknown>;
  userRole?: string;
  branchId?: string;
}

// AI Response Interface
export interface AIResponse<T = unknown> {
  success: boolean;
  data?: T;
  error?: string;
  usage?: {
    tokens?: number;
    model?: string;
  };
}

// AI Configuration
export interface AIConfig {
  stream?: boolean;
  timeout?: number;
  retries?: number;
}

// Logger for AI operations
const aiLogger = createLogger('ai');

/**
 * Central AI Orchestrator
 */
export class AIOrchestrator {
  private static instance: AIOrchestrator;
  private config: AIConfig = {
    stream: false,
    timeout: 30000,
    retries: 2,
  };

  private constructor() {}

  static getInstance(): AIOrchestrator {
    if (!AIOrchestrator.instance) {
      AIOrchestrator.instance = new AIOrchestrator();
    }
    return AIOrchestrator.instance;
  }

  /**
   * Route AI request to appropriate handler
   */
  async route<T = unknown>(request: AIRequest): Promise<AIResponse<T>> {
    const startTime = Date.now();
    
    aiLogger.log('request', {
      details: {
        type: request.type,
        context: request.context?.entityType,
      },
    });

    try {
      let result: AIResponse<T>;

      switch (request.type) {
        case 'chat':
          result = await this.handleChat<T>(request);
          break;
        case 'categorize':
          result = await this.handleCategorize<T>(request);
          break;
        case 'detect':
          result = await this.handleDetect<T>(request);
          break;
        case 'fix':
          result = await this.handleFix<T>(request);
          break;
        case 'analyze':
          result = await this.handleAnalyze<T>(request);
          break;
        case 'generate':
          result = await this.handleGenerate<T>(request);
          break;
        case 'summarize':
          result = await this.handleSummarize<T>(request);
          break;
        default:
          result = { success: false, error: `Unknown AI operation type: ${request.type}` };
      }

      const duration = Date.now() - startTime;
      aiLogger.log('response', {
        details: {
          type: request.type,
          success: result.success,
          duration,
        },
      });

      return result;
    } catch (error) {
      await handleError(error, 'ai', request.type);
      return {
        success: false,
        error: getUserFriendlyMessage(error),
      };
    }
  }

  /**
   * Chat operations - conversational AI
   */
  private async handleChat<T>(request: AIRequest): Promise<AIResponse<T>> {
    const { messages } = request.payload as { messages: Array<{ role: string; content: string }> };
    
    const response = await supabase.functions.invoke('ai-chat', {
      body: { messages },
    });

    if (response.error) {
      return { success: false, error: response.error.message };
    }

    return { success: true, data: response.data as T };
  }

  /**
   * Categorization operations - classify transactions, entities
   */
  private async handleCategorize<T>(request: AIRequest): Promise<AIResponse<T>> {
    const { transactions } = request.payload as { transactions: unknown[] };
    
    const response = await supabase.functions.invoke('smart-categorize-transaction', {
      body: { transactions },
    });

    if (response.error) {
      return { success: false, error: response.error.message };
    }

    return { success: true, data: response.data as T };
  }

  /**
   * Detection operations - smart file/data type detection
   */
  private async handleDetect<T>(request: AIRequest): Promise<AIResponse<T>> {
    const { file } = request.payload as { file: File };
    
    const { data: { session } } = await supabase.auth.getSession();
    
    const formData = new FormData();
    formData.append('file', file);

    const response = await fetch(
      `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/smart-detect`,
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${session?.access_token}`,
        },
        body: formData,
      }
    );

    if (!response.ok) {
      const error = await response.json();
      return { success: false, error: error.error || 'Detection failed' };
    }

    const data = await response.json();
    return { success: true, data: data as T };
  }

  /**
   * Fix operations - auto-correct data issues
   */
  private async handleFix<T>(request: AIRequest): Promise<AIResponse<T>> {
    const { data, importType, issues } = request.payload as {
      data: unknown[];
      importType: string;
      issues: unknown[];
    };
    
    const response = await supabase.functions.invoke('smart-import-fix', {
      body: { data, importType, issues },
    });

    if (response.error) {
      return { success: false, error: response.error.message };
    }

    return { success: true, data: response.data as T };
  }

  /**
   * Analysis operations - insights from data
   */
  private async handleAnalyze<T>(request: AIRequest): Promise<AIResponse<T>> {
    const { entityType, entityId, query } = request.payload as {
      entityType: 'customer' | 'vehicle' | 'rental' | 'order' | 'transaction';
      entityId?: string;
      query: string;
    };

    // Fetch entity data for context
    const contextData = await this.getEntityContext(entityType, entityId);
    
    const response = await supabase.functions.invoke('ai-chat', {
      body: {
        messages: [
          {
            role: 'user',
            content: `Analyze the following ${entityType} data and answer: ${query}\n\nData: ${JSON.stringify(contextData)}`,
          },
        ],
      },
    });

    if (response.error) {
      return { success: false, error: response.error.message };
    }

    return { success: true, data: response.data as T };
  }

  /**
   * Generation operations - create content/suggestions
   */
  private async handleGenerate<T>(request: AIRequest): Promise<AIResponse<T>> {
    const { prompt, context } = request.payload as {
      prompt: string;
      context?: Record<string, unknown>;
    };
    
    const response = await supabase.functions.invoke('ai-chat', {
      body: {
        messages: [
          {
            role: 'user',
            content: context 
              ? `${prompt}\n\nContext: ${JSON.stringify(context)}`
              : prompt,
          },
        ],
      },
    });

    if (response.error) {
      return { success: false, error: response.error.message };
    }

    return { success: true, data: response.data as T };
  }

  /**
   * Summarization operations - condense information
   */
  private async handleSummarize<T>(request: AIRequest): Promise<AIResponse<T>> {
    const { content, maxLength } = request.payload as {
      content: string;
      maxLength?: number;
    };
    
    const response = await supabase.functions.invoke('ai-chat', {
      body: {
        messages: [
          {
            role: 'user',
            content: `Summarize the following in ${maxLength || 100} words or less:\n\n${content}`,
          },
        ],
      },
    });

    if (response.error) {
      return { success: false, error: response.error.message };
    }

    return { success: true, data: response.data as T };
  }

  /**
   * Get entity context for AI operations
   */
  private async getEntityContext(
    entityType: 'customer' | 'vehicle' | 'rental' | 'order' | 'transaction',
    entityId?: string
  ): Promise<Record<string, unknown>> {
    if (!entityId) return {};

    const tableMap = {
      customer: 'customer_profiles' as const,
      vehicle: 'vehicles' as const,
      rental: 'rentals' as const,
      order: 'orders' as const,
      transaction: 'rental_payments' as const,
    };

    const tableName = tableMap[entityType];
    if (!tableName) return {};

    const { data, error } = await supabase
      .from(tableName)
      .select('*')
      .eq('id', entityId)
      .maybeSingle();

    if (error || !data) return {};
    return data as Record<string, unknown>;
  }

  /**
   * Stream chat for real-time responses
   */
  async streamChat(
    messages: Array<{ role: string; content: string }>,
    onDelta: (text: string) => void,
    onDone: () => void
  ): Promise<void> {
    const CHAT_URL = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/ai-chat`;

    aiLogger.log('stream_start', {
      details: { messageCount: messages.length },
    });

    const response = await fetch(CHAT_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY}`,
      },
      body: JSON.stringify({ messages }),
    });

    if (!response.ok || !response.body) {
      throw new Error('Failed to start stream');
    }

    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let textBuffer = '';
    let streamDone = false;

    while (!streamDone) {
      const { done, value } = await reader.read();
      if (done) break;
      textBuffer += decoder.decode(value, { stream: true });

      let newlineIndex: number;
      while ((newlineIndex = textBuffer.indexOf('\n')) !== -1) {
        let line = textBuffer.slice(0, newlineIndex);
        textBuffer = textBuffer.slice(newlineIndex + 1);

        if (line.endsWith('\r')) line = line.slice(0, -1);
        if (line.startsWith(':') || line.trim() === '') continue;
        if (!line.startsWith('data: ')) continue;

        const jsonStr = line.slice(6).trim();
        if (jsonStr === '[DONE]') {
          streamDone = true;
          break;
        }

        try {
          const parsed = JSON.parse(jsonStr);
          const content = parsed.choices?.[0]?.delta?.content;
          if (content) onDelta(content);
        } catch {
          textBuffer = line + '\n' + textBuffer;
          break;
        }
      }
    }

    aiLogger.log('stream_end', {});
    onDone();
  }
}

// Export singleton instance
export const aiOrchestrator = AIOrchestrator.getInstance();

// Convenience functions
export async function routeAI<T = unknown>(request: AIRequest): Promise<AIResponse<T>> {
  return aiOrchestrator.route<T>(request);
}

export async function chatAI(
  messages: Array<{ role: string; content: string }>
): Promise<AIResponse<string>> {
  return aiOrchestrator.route({
    type: 'chat',
    payload: { messages },
  });
}

export async function categorizeTransactions(
  transactions: unknown[]
): Promise<AIResponse<unknown>> {
  return aiOrchestrator.route({
    type: 'categorize',
    payload: { transactions },
  });
}

export async function detectFileType(file: File): Promise<AIResponse<unknown>> {
  return aiOrchestrator.route({
    type: 'detect',
    payload: { file },
  });
}

export async function fixImportData(
  data: unknown[],
  importType: string,
  issues: unknown[]
): Promise<AIResponse<unknown>> {
  return aiOrchestrator.route({
    type: 'fix',
    payload: { data, importType, issues },
  });
}

export async function analyzeEntity(
  entityType: 'customer' | 'vehicle' | 'rental' | 'order' | 'transaction',
  entityId: string,
  query: string
): Promise<AIResponse<unknown>> {
  return aiOrchestrator.route({
    type: 'analyze',
    payload: { entityType, entityId, query },
  });
}

export async function generateContent(
  prompt: string,
  context?: Record<string, unknown>
): Promise<AIResponse<unknown>> {
  return aiOrchestrator.route({
    type: 'generate',
    payload: { prompt, context },
  });
}

export async function summarize(
  content: string,
  maxLength?: number
): Promise<AIResponse<unknown>> {
  return aiOrchestrator.route({
    type: 'summarize',
    payload: { content, maxLength },
  });
}
