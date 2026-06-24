import { Component, inject, Input, OnInit, OnChanges, SimpleChanges } from '@angular/core';
import { RandomNumber } from '../../../../services/utils/encryption/random';

import { StateDataRequestService } from '../services/state-data-request.service';
import { switchMap, timer, map, startWith } from 'rxjs';
import { WebSocketMessageService } from '../../../../services/ws-manager-service/services/websocket-message.service';
import { StateMessage } from '../../../../services/ws-manager-service/models/state-message.model';

@Component({
    selector: 'app-ws-data-control',
    templateUrl: './ws-data-control.component.html',
    styleUrls: ['./ws-data-control.component.scss'],
    standalone: false
})
export class WsDataControlComponent implements OnInit, OnChanges {

  @Input() server!: string;
  @Input() wsServer!: string;
  @Input() jwtToken!: string;
  @Input() user!: any;
  @Input() path: (string|number)[] = ['ai','tests'];

  stateDataRequestService = inject(StateDataRequestService)
  webSocketMessageService = inject(WebSocketMessageService)

  user$ = this.stateDataRequestService.user$
  users$ = this.stateDataRequestService.userList$

  userAction$ = this.stateDataRequestService.userAction$
  .pipe(
    switchMap((action) =>
      timer(3 * 1000).pipe(
        map(() => null),
        startWith(action)
      )
    )
  );

  data$ = this.stateDataRequestService.data$;

  isUser = (user: any, userItem: any) => {
    return user.id === userItem?.id
  }

  getUserLabel = (user: any) => {
    const name = user.name || user.ldap || 'Anonymous';
    const shortId = user.id ? user.id.substring(0, 8) : '';
    return shortId ? `${name} (${shortId})` : name;
  }

  ngOnInit() {
    this.stateDataRequestService.updateConnection(this.server, this.wsServer, this.jwtToken, this.user, this.path);
    this.stateDataRequestService.getData()
  }

  ngOnChanges(changes: SimpleChanges) {
    if (changes['jwtToken'] && !changes['jwtToken'].firstChange) {
      this.stateDataRequestService.updateConnection(this.server, this.wsServer, this.jwtToken, this.user, this.path);
      this.stateDataRequestService.getData()
    }
  }

  onGetData() {
    this.stateDataRequestService.getData()
  }

  onAddData() {
    this.stateDataRequestService.addData()
  }

  onUpdateData(data: any[]) {

    const num = RandomNumber(1000, 9999)
    const firstName = this.user?.name?.split(' ')[0] || 'Demo'
    const lastName = this.user?.name?.split(' ').slice(1).join(' ') || 'User'
    const email = this.user?.email || `demo.user.${num}@example.com`

    const newData = {
      "spiffe": `example.com/developer/${num}`,
      "id": data?.[0]?.id || num,
      "last_name": lastName,
      "email": email,
      "first_name": firstName
    }

    this.stateDataRequestService.updateData(newData)

  }

  onRemoveData(data: any) {
    const lastRec = data[data.length -1]
    this.stateDataRequestService.deleteData(lastRec)
  }

  /**
   * Test direct state message via WebSocketMessageService
   * Sends an UPDATE message that should trigger fetchRecord() in the state manager
   *
   * @param recordId - The record ID to update (default: 63)
   * @param useFakeSessionId - If true, uses a fake sessionId to avoid filtering (default: true)
   * @param customSessionId - Optional custom sessionId (overrides useFakeSessionId if provided)
   */
  onTestDirectStateMessage(recordId: number = 63, useFakeSessionId: boolean = true, customSessionId?: string) {
    // Get actual sessionId from sessionStorage (stored by HTTPManagerStateService)
    const actualSessionId = sessionStorage.getItem('WSID') || 'unknown';

    // Determine sessionId to use
    let sessionId: string;
    if (customSessionId) {
      sessionId = customSessionId;
    } else if (useFakeSessionId) {
      sessionId = `test-${Date.now()}`;
    } else {
      // Use actual sessionId (will be filtered out by receiver)
      sessionId = actualSessionId;
    }

    // Build StateMessage with same structure as CRUD operations
    const stateMessage: StateMessage = {
      sessionId: {
        id: sessionId,
        name: useFakeSessionId ? 'Test Sender' : (this.user?.name || 'Current User')
      },
      content: {
        method: 'UPDATE',
        path: ['ai', 'tests', recordId],
        user: {
          id: sessionId,
          name: useFakeSessionId ? 'Test Sender' : (this.user?.name || 'Current User')
        }
      }
    };

    console.log('🧪 [TEST] Sending direct state message:', {
      recordId,
      sessionId,
      actualSessionId,
      useFakeSessionId,
      stateMessage
    });

    const success = this.webSocketMessageService.sendStateMessage(
      ['ai', 'tests'],
      stateMessage
    );

    console.log('🧪 [TEST] Message sent:', {
      success,
      actualSessionId,
      sentSessionId: sessionId,
      expectedBehavior: success
        ? 'Server will broadcast to SYS-ai/tests subscribers'
        : 'Failed to send (check connection)',
      receiverBehavior: sessionId !== actualSessionId
        ? 'Receiver will process message and call fetchRecord()'
        : 'Receiver will filter out (sessionId match)'
    });
  }

}
