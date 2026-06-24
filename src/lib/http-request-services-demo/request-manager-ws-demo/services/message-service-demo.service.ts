import { Injectable, inject } from '@angular/core';
import { ChannelMessage } from '../../../services/ws-manager-service/models/channel-message.model';
import { StateServiceDemo } from './state-service-demo.service';

/**
 * MessageServiceDemo - Channel messaging service (PUB- prefix channels)
 *
 * Handles:
 * - Sending messages to channels
 * - Channel subscription for messaging
 * - Real-time message broadcast
 */
@Injectable({
  providedIn: 'root'
})
export class MessageServiceDemo {

  private stateService = inject(StateServiceDemo);

  // Expose observables from state service
  channels$ = this.stateService.channels$;
  subscribedChannels$ = this.stateService.subscribedChannels$;
  communicationMessages$ = this.stateService.communicationMessages$;
  latestCommunicationMessages$ = this.stateService.latestCommunicationMessages$;
  connectionStatus$ = this.stateService.connectionStatus$;
  user$ = this.stateService.user$;
  data$ = this.stateService.data$;

  /**
   * Helper to ensure channel has PUB- prefix
   */
  private toPublicChannel(channel: string): string {
    return channel.startsWith('PUB-') ? channel : `PUB-${channel}`;
  }

  /**
   * Helper to strip PUB- prefix for display
   */
  private fromPublicChannel(channel: string): string {
    return channel.startsWith('PUB-') ? channel.replace('PUB-', '') : channel;
  }

  /**
   * Create a new public channel
   */
  createChannel(channel: string) {
    const publicChannel = this.toPublicChannel(channel);
    this.stateService.createChannel(publicChannel);
  }

  /**
   * Get all available channels
   */
  getAllChannels() {
    this.stateService.getAllChannels();
  }

  /**
   * Subscribe to a channel to receive messages
   */
  subscribeToChannel(channel: string) {
    const publicChannel = this.toPublicChannel(channel);
    this.stateService.subscribeToChannel(publicChannel);
  }

  /**
   * Unsubscribe from a channel
   */
  unsubscribeFromChannel(channel: string) {
    const publicChannel = this.toPublicChannel(channel);
    this.stateService.unsubscribeFromChannel(publicChannel);
  }

  /**
   * Send a message to one or more channels
   */
  sendMessage(data: ChannelMessage, channels?: string[]) {
    const publicChannels = channels?.map(ch => this.toPublicChannel(ch));
    console.log('sendMessage', data, 'to channels:', publicChannels);
    this.stateService.wsMessaging(data, publicChannels);
  }

}
