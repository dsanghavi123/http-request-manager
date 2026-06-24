import { Component, inject, OnInit, Input, OnChanges, SimpleChanges } from '@angular/core';
import { FormBuilder, FormControl } from '@angular/forms';

import { HTTPManagerService } from '../../services/request-manager-services/http-manager.service';
import { StateServiceDemo } from './services';

@Component({
    selector: 'app-request-manager-ws-demo',
    templateUrl: './request-manager-ws-demo.component.html',
    styleUrls: ['./request-manager-ws-demo.component.css'],
    standalone: false
})
export class RequestManagerWsDemoComponent implements OnInit, OnChanges {

  httpManagerService = inject(HTTPManagerService)
  stateService = inject(StateServiceDemo)

  fb = inject(FormBuilder)

  @Input() server!: string;
  @Input() wsServer!: string;
  @Input() jwtToken!: string;
  @Input() user!: any;
  @Input() path: string[] = ['ai','tests'];

  user$ = this.stateService.user$

  retryCount$ = this.stateService.wsRetryCount$
  maxRetries$ = this.stateService.wsMaxRetries$

  connectionStatus$ = this.stateService.connectionStatus$
  isConnecting$ = this.stateService.isConnecting$
  connectionError$ = this.stateService.connectionError$

  data$ = this.stateService.data$;
  isPending$ = this.stateService.isPending$;

  wsServerControl = new FormControl('');

  ngOnInit() {
    this.wsServerControl.setValue(this.wsServer ?? '');
    this.stateService.updateConnection(this.server, this.wsServer, this.jwtToken, this.user, this.path);
  }

  ngOnChanges(changes: SimpleChanges) {
    if (changes['wsServer'] && !changes['wsServer'].firstChange && this.wsServerControl.pristine) {
      this.wsServerControl.setValue(changes['wsServer'].currentValue ?? '');
    }
    if (changes['jwtToken'] && !changes['jwtToken'].firstChange) {
      this.stateService.updateConnection(this.server, this.wsServerControl.value ?? '', this.jwtToken, this.user, this.path);
    }
  }

  onConnect() {
    this.stateService.updateConnection(this.server, this.wsServerControl.value ?? '', this.jwtToken, this.user, this.path);
  }

  onDisconnect() {
    this.httpManagerService.disconnect();
  }

}
