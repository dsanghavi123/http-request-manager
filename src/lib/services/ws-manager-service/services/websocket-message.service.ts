import { Injectable, inject } from '@angular/core';
import { WebSocketManagerService } from '../websocket-service/websocket-manager.service';
import { ChannelType } from '../models/channel-type.enum';
import { StateMessage } from '../models/state-message.model';
import { PublicMessage } from '../models/public-message.model';
import { NotificationMessage } from '../models/notification-message.model';
import { LoggerService } from '../../utils/logger.service';

/**
 * WebSocketMessageService - Unified service for sending WebSocket messages
 *
 * Provides type-safe methods for sending messages with automatic prefix management.
 * Supports three message types: State (SYS-), Public (PUB-), and Notification (MES-).
 *
 * Features:
 * - Type-safe message models
 * - Automatic prefix management
 * - Runtime validation
 * - Boolean return values for success/failure
 * - Silent failure with console errors
 */
@Injectable({ providedIn: 'root' })
export class WebSocketMessageService {
  private wsManagerService = inject(WebSocketManagerService);
  private logger = new LoggerService();

  /**
   * Send state message (SYS- prefix)
   * Used for CRUD operations and state synchronization
   *
   * @param path - Path array (e.g., ['ai', 'tests'])
   * @param payload - StateMessage with sessionId and content
   * @returns true if sent successfully, false otherwise
   */
  sendStateMessage(path: (string | number)[], payload: StateMessage): boolean {
    // Validate payload
    if (!payload?.sessionId?.id) {
      this.logger.error('WebSocketMessageService', 'StateMessage must have sessionId.id');
      return false;
    }

    if (!WebSocketManagerService.isConnected()) {
      this.logger.error('WebSocketMessageService', 'Cannot send state message - not connected');
      return false;
    }

    const channel = `${ChannelType.STATE}-${path.join('/')}`;
    // Send flat payload to avoid double-nesting:
    // sendMessageInChannel wraps content in { type, subscribedChannel, content },
    // so we pass { method, path, user } directly instead of the full StateMessage
    this.wsManagerService.sendMessageInChannel(channel, {
      ...payload.content,
      user: payload.sessionId
    });
    return true;
  }

  /**
   * Send public message (PUB- prefix)
   * Used for chat, broadcast, general messaging
   *
   * @param channel - Channel name (without prefix)
   * @param payload - PublicMessage with sessionId and content.message
   * @returns true if sent successfully, false otherwise
   */
  sendPublicMessage(channel: string, payload: PublicMessage): boolean {
    // Validate payload
    if (!payload?.sessionId?.id) {
      this.logger.error('WebSocketMessageService', 'PublicMessage must have sessionId.id');
      return false;
    }

    if (!payload?.content?.message) {
      this.logger.error('WebSocketMessageService', 'PublicMessage must have content.message');
      return false;
    }

    if (!WebSocketManagerService.isConnected()) {
      this.logger.error('WebSocketMessageService', 'Cannot send public message - not connected');
      return false;
    }

    const fullChannel = `${ChannelType.PUBLIC}-${channel}`;
    this.wsManagerService.sendMessageInChannel(fullChannel, payload);
    return true;
  }

  /**
   * Send notification (MES- prefix)
   * Used for persistent notifications with history
   *
   * @param channel - Channel name (without prefix)
   * @param payload - NotificationMessage with sessionId and message
   * @returns true if sent successfully, false otherwise
   */
  sendNotification(channel: string, payload: NotificationMessage): boolean {
    // Validate payload
    if (!payload?.sessionId?.id) {
      this.logger.error('WebSocketMessageService', 'NotificationMessage must have sessionId.id');
      return false;
    }

    if (!payload?.message) {
      this.logger.error('WebSocketMessageService', 'NotificationMessage must have message');
      return false;
    }

    if (!WebSocketManagerService.isConnected()) {
      this.logger.error('WebSocketMessageService', 'Cannot send notification - not connected');
      return false;
    }

    const fullChannel = `${ChannelType.NOTIFICATION}-${channel}`;
    this.wsManagerService.sendMessageInChannel(fullChannel, payload);
    return true;
  }

  /**
   * Send to custom channel (no prefix)
   * User provides full channel name
   *
   * @param channel - Full channel name
   * @param payload - Any message payload
   * @returns true if sent successfully, false otherwise
   */
  sendToCustomChannel(channel: string, payload: any): boolean {
    if (!WebSocketManagerService.isConnected()) {
      this.logger.error('WebSocketMessageService', 'Cannot send custom message - not connected');
      return false;
    }

    this.wsManagerService.sendMessageInChannel(channel, payload);
    return true;
  }
}
