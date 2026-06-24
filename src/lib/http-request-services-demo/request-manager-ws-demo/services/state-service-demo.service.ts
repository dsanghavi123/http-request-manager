import { Injectable } from '@angular/core';

import { DatabaseStorage, DataType, RetryOptions } from '../../../models';
import { HTTPManagerStateService } from '../../../services/request-manager-state-service/http-manager-state.store';
import { ApiRequest } from '../../../services/request-manager-state-service/models/api-request.model';
import { OIDCClient } from '../models/oidc-client.model';

/**
 * StateServiceDemo - Core state management and WebSocket connection service
 *
 * Handles:
 * - WebSocket connection setup
 * - Base HTTP state management
 * - Connection status and retry logic
 */
@Injectable({
  providedIn: 'root'
})
export class StateServiceDemo extends HTTPManagerStateService<any> {

  attempts$ = this.wsRetryAttempts$;
  nextRetry$ = this.wsNextRetry$;

  constructor() {
    super(
      ApiRequest.adapt({
        server: '',
        retry: RetryOptions.adapt({
          times: 3,
          delay: 1,
        }),
        adapter: OIDCClient.adapt,
      }),
      DataType.ARRAY,
      DatabaseStorage.adapt({
        table: 'ws_demo_data',
        expiresIn: '5mn',
      })
    );
  }

  /**
   * Initialize WebSocket connection with server configuration
   * @param server - Backend server URL
   * @param wsServer - WebSocket server URL
   * @param jwtToken - JWT authentication token
   * @param user - User information
   * @param path - Path for constructing channel name (e.g., ['ai','tests'])
   */
  updateConnection(server: string, wsServer: string, jwtToken: string, user: any, path: (string|number)[] = ['ai','tests']) {
    // Construct channel name from path: ['ai','tests'] → 'ai/tests'
    const channelId = path.join('/');

    this.setApiRequestOptions({
      server,
      path, // Set the path for HTTP requests
      retry: RetryOptions.adapt({
        times: 3,
        delay: 1,
      }),
      adapter: OIDCClient.adapt,
      ws: {
        id: channelId,  // Use path-based channel ID instead of hardcoded 'USERS123'
        wsServer,
        jwtToken,
        user,
        retry: RetryOptions.adapt({
          times: 10,
          delay: 5,
        }),
      }
    });

    this.userAction$.subscribe(user => {
      console.log('User Action:', user);
    });
  }

  /**
   * Get all available channels
   */
  override getAllChannels() {
    this.httpManagerService.getAllChannels();
  }

  /**
   * Subscribe to a channel
   */
  override subscribeToChannel(channel: string) {
    super.subscribeToChannel(channel);
  }

  /**
   * Unsubscribe from a channel
   */
  override unsubscribeFromChannel(channel: string) {
    super.unsubscribeFromChannel(channel);
  }

  // =====================
  // Notification Channel Methods (MES- prefix)
  // These override methods from HTTPManagerStateService
  // =====================

  /**
   * Create a notification channel (MES- prefix)
   */
  override createNotificationChannel(channel: string) {
    super.createNotificationChannel(channel);
  }

  /**
   * Get all notification channels list (in-memory)
   */
  override getNotificationChannels() {
    super.getNotificationChannels();
  }

  /**
   * Get today's notification channels from database
   * Returns unique channels that have notifications posted today
   */
  override getTodaysNotificationChannels() {
    super.getTodaysNotificationChannels();
  }

  /**
   * Define and load previous day's notification channels from database
   * Creates channels in memory and broadcasts updated list
   */
  definePreviousNotificationChannels() {
    const options = ApiRequest.adapt({
      path: ['notifications', 'channels', 'define-previous']
    });

    this.httpManagerService.postRequest({}, options).subscribe({
      next: (response: any) => {
        console.log('📋 Previous day channels loaded:', response);
        // The server will broadcast updated channel list to all WebSocket clients
      },
      error: (error) => {
        console.error('❌ Failed to load previous day channels:', error);
      }
    });
  }

  /**
   * Subscribe to notification channel with optional date filters
   */
  override subscribeToNotificationChannel(channel: string, options?: { startEpoch?: number; endEpoch?: number }, user?: any) {
    super.subscribeToNotificationChannel(channel, options, user);
  }

  /**
   * Unsubscribe from notification channel
   */
  override unsubscribeFromNotificationChannel(channel: string) {
    super.unsubscribeFromNotificationChannel(channel);
  }

  /**
   * Send a notification to a channel
   */
  override sendNotification(channel: string, content: any) {
    super.sendNotification(channel, content);
  }

}
