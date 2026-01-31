import { Injectable } from '@nestjs/common';
import { AsyncLocalStorage } from 'async_hooks';

/**
 * Request Context Interface
 * Stores information about the current request throughout its lifecycle
 */
export interface RequestContext {
  requestId: string;
  correlationId?: string;
  userId?: string;
  userEmail?: string;
  ip?: string;
  userAgent?: string;
  method?: string;
  url?: string;
  timestamp: Date;
  metadata?: Record<string, any>;
}

/**
 * Request Context Service
 * 
 * Provides request-scoped context storage using AsyncLocalStorage
 * This allows access to request context from anywhere in the call chain
 * without explicitly passing it through function parameters
 */
@Injectable()
export class RequestContextService {
  private static asyncLocalStorage = new AsyncLocalStorage<RequestContext>();

  /**
   * Run a function within a request context
   */
  static run<T>(context: RequestContext, callback: () => T): T {
    return this.asyncLocalStorage.run(context, callback);
  }

  /**
   * Get the current request context
   */
  static getContext(): RequestContext | undefined {
    return this.asyncLocalStorage.getStore();
  }

  /**
   * Get the current request ID
   */
  static getRequestId(): string | undefined {
    return this.getContext()?.requestId;
  }

  /**
   * Get the current correlation ID
   */
  static getCorrelationId(): string | undefined {
    return this.getContext()?.correlationId;
  }

  /**
   * Get the current user ID
   */
  static getUserId(): string | undefined {
    return this.getContext()?.userId;
  }

  /**
   * Update metadata in current context
   */
  static setMetadata(key: string, value: any): void {
    const context = this.getContext();
    if (context) {
      if (!context.metadata) {
        context.metadata = {};
      }
      context.metadata[key] = value;
    }
  }

  /**
   * Get metadata from current context
   */
  static getMetadata(key?: string): any {
    const context = this.getContext();
    if (!context?.metadata) return undefined;
    
    if (key) {
      return context.metadata[key];
    }
    
    return context.metadata;
  }

  /**
   * Set user information in current context
   */
  static setUser(userId: string, userEmail?: string): void {
    const context = this.getContext();
    if (context) {
      context.userId = userId;
      if (userEmail) {
        context.userEmail = userEmail;
      }
    }
  }

  /**
   * Check if we're in a request context
   */
  static hasContext(): boolean {
    return this.getContext() !== undefined;
  }

  /**
   * Create a new request context
   */
  static createContext(
    requestId: string,
    correlationId?: string,
    partial?: Partial<Omit<RequestContext, 'requestId' | 'timestamp'>>,
  ): RequestContext {
    return {
      requestId,
      correlationId: correlationId || requestId,
      timestamp: new Date(),
      ...partial,
    };
  }

  /**
   * Clone current context with modifications
   */
  static cloneContext(modifications?: Partial<RequestContext>): RequestContext | undefined {
    const current = this.getContext();
    if (!current) return undefined;

    return {
      ...current,
      ...modifications,
    };
  }
}
