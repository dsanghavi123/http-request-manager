import { Component, inject, Input, OnInit, OnDestroy } from '@angular/core';
import { NotificationServiceDemo } from '../../services/notification-service-demo.service';
import { StateServiceDemo } from '../../services/state-service-demo.service';
import { FormBuilder, FormControl, Validators } from '@angular/forms';
import { Subject, takeUntil, filter, startWith, distinctUntilChanged, map, tap, combineLatest } from 'rxjs';

@Component({
    selector: 'app-ws-notifications',
    templateUrl: './ws-notifications.component.html',
    styleUrls: ['./ws-notifications.component.css'],
    standalone: false
})
export class WsNotificationsComponent implements OnInit, OnDestroy {

  @Input() server!: string;
  @Input() wsServer!: string;
  @Input() jwtToken!: string;
  @Input() user!: any;

  private destroy$ = new Subject<void>();

  fb = inject(FormBuilder);
  notificationService = inject(NotificationServiceDemo);
  stateService = inject(StateServiceDemo);

  // Combine in-memory channels and today's DB channels, dedupe and strip prefix for display
  todaysNotificationChannels$ = combineLatest([
    this.notificationService.notificationChannels$.pipe(startWith([] as string[])),
    this.notificationService.todaysNotificationChannels$.pipe(startWith([] as string[]))
  ]).pipe(
    tap(([inMemory, fromDb]) => console.log('📢 In-memory channels:', inMemory, 'DB channels:', fromDb)),
    map(([inMemory, fromDb]) => {
      // Merge both sources and dedupe
      const allChannels = [...(inMemory || []), ...(fromDb || [])];
      const uniqueChannels = [...new Set(allChannels)]
        .filter(channel => channel.startsWith('MES-'))
        .map(channel => channel.replace('MES-', ''));
      return uniqueChannels.sort();
    }),
    tap(channels => console.log('📢 Combined channels for display:', channels)),
    distinctUntilChanged((prev, curr) => prev.length === curr.length && prev.every((v, i) => v === curr[i]))
  );

  // Track subscribed notification channels, strip prefix for display
  subscribedNotificationChannels$ = this.notificationService.subscribedNotificationChannels$.pipe(
    map(set => Array.from(set)
      .filter(channel => channel.startsWith('MES-'))
      .map(channel => channel.replace('MES-', ''))
    ),
    startWith([] as string[]),
    distinctUntilChanged((prev, curr) => prev.length === curr.length && prev.every((v, i) => v === curr[i]))
  );

  // Notification messages
  notificationMessages$ = this.notificationService.notificationMessages$;

  connectionStatus$ = this.stateService.connectionStatus$;

  /**
   * Helper to ensure channel has MES- prefix for outgoing communication
   */
  private toNotificationChannel(channel: string): string {
    return channel.startsWith('MES-') ? channel : `MES-${channel}`;
  }

  // Form for creating new notification channels
  newChannelName = this.fb.control<string>('', [Validators.required, Validators.minLength(2)]);

  // Channel connection selection
  selectedConnectionChannel = this.fb.control<string | null>(null);
  connectedChannel: string | null = null;

  // Table columns for notifications display
  displayedColumns: string[] = ['date', 'user', 'message'];

  // Form for date filter when subscribing
  dateFilter = this.fb.group({
    startDate: this.fb.control<Date | null>(null),
    endDate: this.fb.control<Date | null>(null),
  });

  // Form for sending notifications
  notificationForm = this.fb.group({
    content: this.fb.control<string | null>(null, Validators.required),
  });

  get content() {
    return this.notificationForm.get('content') as FormControl;
  }

  /**
   * Check if currently connected to a channel
   */
  isChannelConnected(subscribedChannels: string[]): boolean {
    return this.connectedChannel !== null && subscribedChannels.includes(this.connectedChannel);
  }

  /**
   * Connect to the selected channel
   */
  onConnectToChannel() {
    const channel = this.selectedConnectionChannel.value;
    if (!channel) return;

    this.connectedChannel = channel;
    this.onSubscribeToChannel(channel);
  }

  /**
   * Disconnect from the current channel
   */
  onDisconnectFromChannel() {
    if (this.connectedChannel) {
      this.onUnsubscribeFromChannel(this.connectedChannel);
      this.connectedChannel = null;
    }
  }

  ngOnInit() {
    // Request today's notification channels when connection is established
    this.connectionStatus$.pipe(
      filter(isConnected => isConnected),
      takeUntil(this.destroy$)
    ).subscribe(() => {
      // Request the list of today's notification channels from database
      this.notificationService.getTodaysNotificationChannels();
    });
  }

  ngOnDestroy() {
    this.destroy$.next();
    this.destroy$.complete();
  }

  /**
   * Create a new notification channel
   */
  onCreateChannel() {
    if (this.newChannelName.invalid) return;

    const channelName = this.newChannelName.value?.trim();
    if (channelName) {
      this.notificationService.createNotificationChannel(channelName);
      this.newChannelName.reset();
    }
  }

  /**
   * Define and load previous channels
   */
  onDefinePreviousChannels() {
    this.notificationService.definePreviousNotificationChannels();
  }

  /**
   * Subscribe to a notification channel with optional date filter
   */
  onSubscribeToChannel(channel: string) {
    const startDate = this.dateFilter.get('startDate')?.value as Date | null;
    const endDate = this.dateFilter.get('endDate')?.value as Date | null;

    const options: { startEpoch?: number; endEpoch?: number } = {};

    if (startDate) {
      // Set to start of day
      const startOfDay = new Date(startDate);
      startOfDay.setHours(0, 0, 0, 0);
      options.startEpoch = Math.floor(startOfDay.getTime() / 1000);
    }
    if (endDate) {
      // Set to end of day
      const endOfDay = new Date(endDate);
      endOfDay.setHours(23, 59, 59, 999);
      options.endEpoch = Math.floor(endOfDay.getTime() / 1000);
    }

    this.notificationService.subscribeToNotificationChannel(channel, options, this.user);
  }

  /**
   * Unsubscribe from a notification channel
   */
  onUnsubscribeFromChannel(channel: string) {
    this.notificationService.unsubscribeFromNotificationChannel(channel);
  }

  /**
   * Check if currently subscribed to a channel
   */
  isSubscribed(channel: string, subscribedChannels: string[]): boolean {
    return subscribedChannels.includes(channel);
  }

  /**
   * Handle chip click - toggle subscription state
   */
  onChipClick(channel: string, subscribedChannels: string[]) {
    const isCurrentlySubscribed = this.isSubscribed(channel, subscribedChannels);
    if (isCurrentlySubscribed) {
      this.onUnsubscribeFromChannel(channel);
    } else {
      this.onSubscribeToChannel(channel);
    }
  }

  /**
   * Send a notification
   */
  onSendNotification() {
    this.notificationForm.markAllAsTouched();

    if (this.notificationForm.invalid) return;

    const channel = this.connectedChannel;
    if (!channel) return;

    const messageContent = {
      message: this.content.value
    };

    this.notificationService.sendNotification(channel, messageContent, this.user);
    this.content.reset();
  }

  /**
   * Format epoch timestamp to readable date/time
   */
  formatTimestamp(epoch: number): string {
    return new Date(epoch * 1000).toLocaleString();
  }

  /**
   * Get today's date in YYYY-MM-DD format for date input default
   */
  getTodayDate(): string {
    return new Date().toISOString().split('T')[0];
  }

}
