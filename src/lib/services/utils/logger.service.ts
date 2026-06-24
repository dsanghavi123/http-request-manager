import { Injectable, isDevMode } from '@angular/core';

/**
 * LoggerService for http-request-manager library
 *
 * Automatically enables debug logging in development mode,
 * disables it in production mode.
 *
 * Usage:
 * ```typescript
 * constructor(private logger: LoggerService) {}
 *
 * this.logger.debug('WebSocket', 'Connected successfully');
 * this.logger.info('HTTP', 'Request completed', { status: 200 });
 * this.logger.warn('State', 'Cache miss for key', { key: 'user' });
 * this.logger.error('Database', 'Connection failed', error);
 * ```
 */
@Injectable({
  providedIn: 'root'
})
export class LoggerService {
  private static readonly DEBUG_FLAG_KEY = 'HTTP_MGR_DEBUG';
  private debugMode: boolean;

  constructor() {
    this.debugMode = isDevMode() && this.isDebugFlagEnabled();
  }

  /**
   * Debug level logging - only shown in development mode
   * Use for: Detailed diagnostic information, state changes, connection events
   */
  debug(context: string, message: string, data?: any): void {
    if (this.debugMode) {
      console.log(`[HTTP-MGR DEBUG] ${context}: ${message}`, data ?? '');
    }
  }

  /**
   * Info level logging - only shown in development mode
   * Use for: Important operational messages, successful operations
   */
  info(context: string, message: string, data?: any): void {
    if (this.debugMode) {
      console.info(`[HTTP-MGR INFO] ${context}: ${message}`, data ?? '');
    }
  }

  /**
   * Warning level logging - always shown
   * Use for: Potential issues, deprecated usage, recoverable errors
   */
  warn(context: string, message: string, data?: any): void {
    console.warn(`[HTTP-MGR WARN] ${context}: ${message}`, data ?? '');
  }

  /**
   * Error level logging - always shown
   * Use for: Actual errors, failures, exceptions
   */
  error(context: string, message: string, data?: any): void {
    console.error(`[HTTP-MGR ERROR] ${context}: ${message}`, data ?? '');
  }

  /**
   * Check if debug mode is enabled (development mode)
   */
  isDebugEnabled(): boolean {
    return this.debugMode;
  }

  private isDebugFlagEnabled(): boolean {
    try {
      if (typeof globalThis === 'undefined' || !globalThis.localStorage) {
        return true;
      }

      const value = globalThis.localStorage.getItem(LoggerService.DEBUG_FLAG_KEY);
      if (value === null) {
        return true;
      }

      const normalized = value.trim().toLowerCase();
      return !['0', 'false', 'off', 'no'].includes(normalized);
    } catch {
      return true;
    }
  }
}
