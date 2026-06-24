/**
 * @deprecated Use `ChannelPresenceSignalsService` instead.
 * This file is kept for backwards compatibility only.
 */
import { Injectable, inject, signal, computed, effect } from '@angular/core';
import { toObservable } from '@angular/core/rxjs-interop';
import { WebSocketSignalsManagerService } from './websocket-signals-manager.service';

/**
 * MessageTrackerSignalsService - Signal-based message tracking
 *
 * Tracks WebSocket messages, channel metadata, and user presence using signals.
 * Provides real-time reactivity for message-driven applications.
 */
/**
 * @deprecated Use `ChannelPresenceSignalsService` from `channel-presence-signals.service.ts` instead.
 */
@Injectable({
  providedIn: 'root',
})
export class MessageTrackerSignalsService {

  private wsManager = inject(WebSocketSignalsManagerService);

  // Signal-based state
  private messagesSignal = signal<any>(null);
  public readonly messages = this.messagesSignal.asReadonly();
  public readonly messages$ = toObservable(this.messagesSignal);

  private channelMetadataSignal = signal<Map<string, any>>(new Map());
  public readonly channelMetadata = this.channelMetadataSignal.asReadonly();
  public readonly channelMetadata$ = toObservable(this.channelMetadataSignal);

  private usersInChannelsSignal = signal<Map<string, Set<string>>>(new Map());
  public readonly usersInChannels = this.usersInChannelsSignal.asReadonly();
  public readonly usersInChannels$ = toObservable(this.usersInChannelsSignal);

  // Computed signals for derived state
  readonly messageCount = computed(() => {
    const metadata = this.channelMetadataSignal();
    let count = 0;
    metadata.forEach(data => count += data.count);
    return count;
  });

  readonly activeChannels = computed(() => {
    return Array.from(this.channelMetadataSignal().keys());
  });

  constructor() {
    // Track messages from WebSocket
    effect(() => {
      const message = this.wsManager.messages();
      if (message) {
        this.trackMessage(message);
      }
    });

    // Track connection status
    effect(() => {
      const connected = this.wsManager.connectionStatus();
      if (!connected) {
        this.onDisconnect();
      }
    });
  }

  trackMessage(message: any): void {
    // Store message
    this.messagesSignal.set(message);

    // Update channel metadata
    if (message.channel) {
      this.updateChannelMetadata(message.channel, message);
    }

    // Update user presence if applicable
    if (message.user && message.channel) {
      this.updateUserPresence(message.channel, message.user);
    }
  }

  private updateChannelMetadata(channel: string, message: any): void {
    this.channelMetadataSignal.update(metadata => {
      const updated = new Map(metadata);
      const current = updated.get(channel) || { count: 0, lastMessage: null, lastUpdated: 0 };
      updated.set(channel, {
        ...current,
        count: current.count + 1,
        lastMessage: message,
        lastUpdated: Date.now()
      });
      return updated;
    });
  }

  private updateUserPresence(channel: string, user: string): void {
    this.usersInChannelsSignal.update(users => {
      const updated = new Map(users);
      const channelUsers = new Set(updated.get(channel) || []);
      channelUsers.add(user);
      updated.set(channel, channelUsers);
      return updated;
    });
  }

  removeUserFromChannel(channel: string, user: string): void {
    this.usersInChannelsSignal.update(users => {
      const updated = new Map(users);
      const channelUsers = updated.get(channel);
      if (channelUsers) {
        channelUsers.delete(user);
        updated.set(channel, channelUsers);
      }
      return updated;
    });
  }

  subscribeToChannel(channel: string): void {
    this.wsManager.subscribeToChannel(channel);
  }

  unsubscribeFromChannel(channel: string): void {
    this.wsManager.unsubscribeFromChannel(channel);
    this.removeUserFromChannel(channel, 'current-user');
  }

  // Selectors
  getMessageCount(channel: string): number {
    const metadata = this.channelMetadataSignal();
    return metadata.get(channel)?.count || 0;
  }

  getLastMessage(channel: string): any {
    const metadata = this.channelMetadataSignal();
    return metadata.get(channel)?.lastMessage || null;
  }

  getActiveChannels(): string[] {
    return Array.from(this.channelMetadataSignal().keys());
  }

  getUsersInChannel(channel: string): string[] {
    const users = this.usersInChannelsSignal().get(channel);
    return users ? Array.from(users) : [];
  }

  private onDisconnect(): void {
    // Clear state on disconnect
    this.messagesSignal.set(null);
    this.channelMetadataSignal.set(new Map());
    this.usersInChannelsSignal.set(new Map());
  }
}
