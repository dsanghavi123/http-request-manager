import { Injectable, inject } from '@angular/core';
import { BehaviorSubject } from 'rxjs';
import { StateServiceDemo } from './state-service-demo.service';

/**
 * Notification message interface
 */
export interface NotificationMessage {
  id: number;
  channel: string;
  created: number;  // epoch seconds
  user_name: string;
  sessionId: any;
  content: any;
}

/**
 * NotificationServiceDemo - Notification channel service (MES- prefix channels)
 *
 * Handles:
 * - Creating notification channels
 * - Subscribing to notifications with date filters
 * - Sending notifications (persisted to database)
 * - Receiving real-time and historical notifications
 */
@Injectable({
  providedIn: 'root'
})
export class NotificationServiceDemo {

  private stateService = inject(StateServiceDemo);

  // Notification channels from state service (in-memory - contains MES- channels from server)
  notificationChannels$ = this.stateService.notificationChannels$;

  // Today's notification channels from database (channels with data for today)
  todaysNotificationChannels$ = this.stateService.todaysNotificationChannels$;

  private subscribedNotificationChannelsSubject = new BehaviorSubject<Set<string>>(new Set());
  subscribedNotificationChannels$ = this.subscribedNotificationChannelsSubject.asObservable();

  // Notification messages from state service
  notificationMessages$ = this.stateService.notificationMessages$;

  // Latest notification from state service
  latestNotification$ = this.stateService.latestNotification$;

  // Expose connection status from state service
  connectionStatus$ = this.stateService.connectionStatus$;

  /**
   * Create a notification channel
   * NOTE: MES- prefix is added automatically by HTTPManagerStateService
   */
  createNotificationChannel(channel: string) {
    console.log('📢 createNotificationChannel:', channel);
    this.stateService.createNotificationChannel(channel);
  }

  /**
   * Get all notification channels (in-memory)
   */
  getNotificationChannels() {
    console.log('📢 getNotificationChannels');
    this.stateService.getNotificationChannels();
  }

  /**
   * Get today's notification channels from database
   * Returns unique channels that have notifications posted today
   */
  getTodaysNotificationChannels() {
    console.log('📢 getTodaysNotificationChannels (from DB)');
    this.stateService.getTodaysNotificationChannels();
  }

  /**
   * Define and load previous day's notification channels from database
   * Creates channels in memory and broadcasts updated list
   */
  definePreviousNotificationChannels() {
    console.log('📢 definePreviousNotificationChannels');
    this.stateService.definePreviousNotificationChannels();
  }

  /**
   * Subscribe to a notification channel with optional date filter
   * NOTE: MES- prefix is added automatically by HTTPManagerStateService
   * @param channel Base channel name (without MES- prefix)
   * @param options { startEpoch?, endEpoch? }
   * @param user User info for subscription
   */
  subscribeToNotificationChannel(channel: string, options?: { startEpoch?: number; endEpoch?: number }, user?: any) {
    // Add MES- prefix for local tracking (to match what state service sends)
    const prefixedChannel = channel.startsWith('MES-') ? channel : `MES-${channel}`;
    console.log('📢 subscribeToNotificationChannel:', prefixedChannel, options);

    // Add to local subscribed channels immediately for UI feedback
    const currentSubs = this.subscribedNotificationChannelsSubject.value;
    currentSubs.add(prefixedChannel);
    this.subscribedNotificationChannelsSubject.next(new Set(currentSubs));

    // Send subscription request to server (state service adds MES- prefix)
    this.stateService.subscribeToNotificationChannel(channel, options, user);
  }

  /**
   * Unsubscribe from a notification channel
   * NOTE: MES- prefix is added automatically by HTTPManagerStateService
   */
  unsubscribeFromNotificationChannel(channel: string) {
    // Add MES- prefix for local tracking (to match what state service sends)
    const prefixedChannel = channel.startsWith('MES-') ? channel : `MES-${channel}`;
    console.log('📢 unsubscribeFromNotificationChannel:', prefixedChannel);

    // Remove from local subscribed channels immediately for UI feedback
    const currentSubs = this.subscribedNotificationChannelsSubject.value;
    currentSubs.delete(prefixedChannel);
    this.subscribedNotificationChannelsSubject.next(new Set(currentSubs));

    // Send unsubscription request to server (state service adds MES- prefix)
    this.stateService.unsubscribeFromNotificationChannel(channel);
  }

  /**
   * Send a notification to a channel
   * NOTE: MES- prefix is added automatically by HTTPManagerStateService
   */
  sendNotification(channel: string, content: any, user?: any) {
    const notificationContent = {
      sessionId: {
        id: user?.id,
        ldap: user?.ldap,
        name: user?.name,
        email: user?.email,
        color: user?.color,
      },
      ...content
    };

    console.log('📢 sendNotification:', channel, notificationContent);

    // State service adds MES- prefix
    this.stateService.sendNotification(channel, notificationContent);
  }

}
