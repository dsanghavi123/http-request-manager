import { Component, inject, Input, OnInit, OnDestroy } from '@angular/core';
import { MessageServiceDemo } from '../../services/message-service-demo.service';
import { StateServiceDemo } from '../../services/state-service-demo.service';
import { FormBuilder, FormControl, Validators } from '@angular/forms';
import { Observable, combineLatest, map, EMPTY, Subject, takeUntil, filter, take, startWith, distinctUntilChanged } from 'rxjs';

import { ChannelMessage } from '../../../../services/ws-manager-service/models/channel-message.model';
import { MessageDisplayRouterService } from '../../../../message-display/services/message-display-router.service';

@Component({
    selector: 'app-ws-messaging',
    templateUrl: './ws-messaging.component.html',
    styleUrls: ['./ws-messaging.component.css'],
    standalone: false
})
export class WsMessagingComponent implements OnInit, OnDestroy {

  @Input() server!: string;
  @Input() wsServer!: string;
  @Input() jwtToken!: string;
  @Input() user!: any;
  @Input() path: (string|number)[] = ['ai','tests'];  // Default path for channel name

  private destroy$ = new Subject<void>();

  fb = inject(FormBuilder);
  messageService = inject(MessageServiceDemo);
  stateService = inject(StateServiceDemo);
  messageDisplayService = inject(MessageDisplayRouterService);

  // Only show public channels (starting with "PUB-"), strip prefix for display
  // SYS- channels are private/internal and hidden from users
  channels$ = this.messageService.channels$.pipe(
    map(channels => channels
      ?.filter(channel => channel.startsWith('PUB-'))
      .map(channel => channel.replace('PUB-', '')) || []
    ),
    startWith([] as string[]),
    distinctUntilChanged((prev, curr) => prev.length === curr.length && prev.every((v, i) => v === curr[i]))
  );

  // Track subscribed public channels only, strip prefix for display
  subscribedChannels$ = this.messageService.subscribedChannels$.pipe(
    map(set => Array.from(set)
      .filter(channel => channel.startsWith('PUB-'))
      .map(channel => channel.replace('PUB-', ''))
    ),
    startWith([] as string[]),
    distinctUntilChanged((prev, curr) => prev.length === curr.length && prev.every((v, i) => v === curr[i]))
  );

  user$ = this.stateService.user$;

  data$ = this.stateService.data$;

  connectionStatus$ = this.stateService.connectionStatus$;

  // Form for creating new channels
  newChannelName = this.fb.control<string>('', [Validators.required, Validators.minLength(2)])

  // Form for selecting channels to send to and message content
  messages = this.fb.group({
    selectedChannels: this.fb.control<string[]>([], Validators.required),
    content: this.fb.control<string|null>(null, Validators.required),
  })

  get selectedChannels() {
    return this.messages.get('selectedChannels') as FormControl
  }

  get content() {
    return this.messages.get('content') as FormControl
  }

  communicationMessages$ = this.messageService.communicationMessages$;
  latestCommunicationMessages$ = this.messageService.latestCommunicationMessages$;

  chat$: Observable<{ user: any, messages: any[]}|any> = combineLatest([this.user$, this.communicationMessages$])
  .pipe(
    map(([user, messages]: any) => ({ user, messages })),
    map(obj => {

      if(!obj.user) return EMPTY

      const mainUser = ''

      const messages = obj.messages.map((item: any) => {
        // Message transformation logic
      })

      return { user: mainUser, messages }

    })
  );

  ngOnInit() {

    this.stateService.updateConnection(this.server, this.wsServer, this.jwtToken, this.user, this.path);

    // Only trigger once when connection becomes true
    this.connectionStatus$.pipe(
      filter(status => status === true),
      take(1),
      takeUntil(this.destroy$)
    ).subscribe(() => {
      console.log('📋 Fetching channels after connection...');
      this.messageService.getAllChannels();
    });

    // Subscribe to latest messages and display using rule-based routing
    this.latestCommunicationMessages$.pipe(
      filter(message => !!message),
      takeUntil(this.destroy$)
    ).subscribe((message: any) => {
      console.log('🔔 Message received, routing to display:', message);

      // NEW: Delegate to MessageDisplayRouterService
      // The message payload determines the display type via rules
      this.messageDisplayService.display(message);

      // OLD: Hardcoded snackbar (removed)
      // const messageContent = message.content?.content?.message || message.content?.message || '';
      // this.toastService.toastMessage(...);
    });

  }

  ngOnDestroy() {
    this.destroy$.next();
    this.destroy$.complete();
  }

  /**
   * Create a new public channel without auto-subscribing
   * NOTE: PUB- prefix is added by messageService.createChannel
   */
  onCreateChannel() {
    if (this.newChannelName.invalid) return;

    const channelName = this.newChannelName.value?.trim();
    if (channelName) {
      // Pass base channel name - service adds PUB- prefix
      this.messageService.createChannel(channelName);
      this.newChannelName.reset();
      // Server will broadcast updated channel list to all clients automatically
    }
  }

  /**
   * Subscribe to a channel to receive messages
   * NOTE: PUB- prefix is added by messageService.subscribeToChannel
   */
  onSubscribeToChannel(channel: string) {
    // Pass base channel name - service adds PUB- prefix
    this.messageService.subscribeToChannel(channel);
    // Reset channel selection when subscriptions change
    this.selectedChannels.reset([]);
  }

  /**
   * Unsubscribe from a channel
   * NOTE: PUB- prefix is added by messageService.unsubscribeFromChannel
   */
  onUnsubscribeFromChannel(channel: string) {
    // Pass base channel name - service adds PUB- prefix
    this.messageService.unsubscribeFromChannel(channel);
    // Reset channel selection when subscriptions change
    this.selectedChannels.reset([]);
  }

  /**
   * Handle chip toggle for subscribe/unsubscribe
   */
  onChipToggle(event: any, channel: string) {
    const isSelected = event.selected;

    console.log('🎯 Chip toggle event:', {
      channel,
      isSelected,
      option: event.source
    });

    if (isSelected) {
      this.onSubscribeToChannel(channel);
    } else {
      this.onUnsubscribeFromChannel(channel);
    }
  }

  /**
   * Check if currently subscribed to a channel
   * Compares display names (without PUB- prefix)
   */
  isSubscribed(channel: string, subscribedChannels: string[]): boolean {
    return subscribedChannels.includes(channel);
  }

  onSendMessage() {
    this.messages.markAllAsTouched()

    if (this.messages.invalid) return

    const channelsToSend = this.selectedChannels.value as string[]
    if (channelsToSend.length === 0) return

    // Get user from observable - subscribe once
    this.user$.pipe(take(1)).subscribe(user => {
      if (!user) {
        console.error('❌ No user found');
        return;
      }

      // Pass base channel names - service adds PUB- prefix
      const message = ChannelMessage.adapt({
        sessionId: {  // user object with 'id' as the ID field
          id: user.id,
          ldap: user.ldap,
          name: user.name,
          email: user.email,
        },
        content: { message: this.messages.value.content },
      })

      this.messageService.sendMessage(message, channelsToSend);
      this.content.reset();
    });

  }

}
