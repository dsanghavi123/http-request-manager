import { Injectable, inject, signal, computed, DestroyRef } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { WebSocketManagerService } from './websocket-service/websocket-manager.service';
import { WSOptions } from '../request-manager-state-service';

/**
 * WebSocketSignalsManagerService - Signal-based WebSocket connection manager
 *
 * Provides signal-based reactivity for WebSocket connections while maintaining
 * singleton connection pattern. Offers both signals and observables for compatibility.
 */
@Injectable({
  providedIn: 'root',
})
export class WebSocketSignalsManagerService {

  private wsManager = inject(WebSocketManagerService);
  private destroyRef = inject(DestroyRef);

  // Signal-based state (primary API)
  private static connectionStatusSignal = signal<boolean>(false);
  public readonly connectionStatus = WebSocketSignalsManagerService.connectionStatusSignal.asReadonly();

  private static messagesSignal = signal<any>(null);
  public readonly messages = WebSocketSignalsManagerService.messagesSignal.asReadonly();

  private static subscribedChannelsSignal = signal<Set<string>>(new Set());
  public readonly subscribedChannels = WebSocketSignalsManagerService.subscribedChannelsSignal.asReadonly();

  private static isConnectingSignal = signal<boolean>(false);
  public readonly isConnecting = WebSocketSignalsManagerService.isConnectingSignal.asReadonly();

  private static retryCountSignal = signal<number>(0);
  public readonly retryCount = WebSocketSignalsManagerService.retryCountSignal.asReadonly();

  private static maxRetriesSignal = signal<number>(0);
  public readonly maxRetries = WebSocketSignalsManagerService.maxRetriesSignal.asReadonly();

  private static connectionErrorSignal = signal<string | null>(null);
  public readonly connectionError = WebSocketSignalsManagerService.connectionErrorSignal.asReadonly();

  constructor() {
    this.wsManager.messages$.pipe(takeUntilDestroyed(this.destroyRef)).subscribe(message => {
      WebSocketSignalsManagerService.messagesSignal.set(message);
    });

    this.wsManager.connectionStatus$.pipe(takeUntilDestroyed(this.destroyRef)).subscribe(status => {
      WebSocketSignalsManagerService.connectionStatusSignal.set(status);
    });

    this.wsManager.subscribedChannels$.pipe(takeUntilDestroyed(this.destroyRef)).subscribe(channels => {
      WebSocketSignalsManagerService.subscribedChannelsSignal.set(channels);
    });

    this.wsManager.isConnecting$.pipe(takeUntilDestroyed(this.destroyRef)).subscribe(status => {
      WebSocketSignalsManagerService.isConnectingSignal.set(status);
    });

    this.wsManager.retryCount$.pipe(takeUntilDestroyed(this.destroyRef)).subscribe(count => {
      WebSocketSignalsManagerService.retryCountSignal.set(count);
    });

    this.wsManager.maxRetries$.pipe(takeUntilDestroyed(this.destroyRef)).subscribe(max => {
      WebSocketSignalsManagerService.maxRetriesSignal.set(max);
    });

    this.wsManager.connectionError$.pipe(takeUntilDestroyed(this.destroyRef)).subscribe(err => {
      WebSocketSignalsManagerService.connectionErrorSignal.set(err);
    });
  }

  // Connection Management
  connect(options: WSOptions, jwtToken: string): void {
    this.wsManager.connect(options, jwtToken);
  }

  disconnect(): void {
    this.wsManager.disconnect();
  }

  // Channel Subscription
  subscribeToChannel(channel: string): void {
    this.wsManager.subscribeToChannel(channel);
  }

  subscribeToChannels(channels: string[]): void {
    channels.forEach(channel => this.subscribeToChannel(channel));
  }

  unsubscribeFromChannel(channel: string): void {
    this.wsManager.unsubscribeFromChannel(channel);
  }

  getSubscribedChannels(): Set<string> {
    return WebSocketSignalsManagerService.subscribedChannelsSignal();
  }

  // Message Sending
  sendBroadcast(content: any): void {
    this.wsManager.sendBroadcast(content);
  }

  sendMessageInChannel(channel: string, content: any): void {
    this.wsManager.sendMessageInChannel(channel, content);
  }

  sendChannelMessage(channel: string, content: any): void {
    this.wsManager.sendChannelMessage(channel, content);
  }

  sendChannelMessageToChannels(channels: string[], content: any): void {
    this.wsManager.sendChannelMessageToChannels(channels, content);
  }

  sendMessageToUser(user: string, content: any): void {
    this.wsManager.sendMessageToUser(user, content);
  }

  // Channel Management
  getAllChannels(): void {
    this.wsManager.getAllChannels();
  }

  createChannel(channel: string): void {
    this.wsManager.createChannel(channel);
  }

  deleteChannel(channel: string): void {
    this.wsManager.deleteChannel(channel);
  }

  getUsersInChannel(channel: string): void {
    this.wsManager.getUsersInChannel(channel);
  }

  // Notification Methods
  createNotificationChannel(channel: string): void {
    this.wsManager.createNotificationChannel(channel);
  }

  getNotificationChannels(): void {
    this.wsManager.getNotificationChannels();
  }

  getTodaysNotificationChannels(): void {
    this.wsManager.getTodaysNotificationChannels();
  }

  subscribeToNotificationChannel(channel: string, options?: any, user?: any): void {
    this.wsManager.subscribeToNotificationChannel(channel, options, user);
  }

  unsubscribeFromNotificationChannel(channel: string): void {
    this.wsManager.unsubscribeFromNotificationChannel(channel);
  }

  sendNotification(channel: string, content: any): void {
    this.wsManager.sendNotification(channel, content);
  }
}
