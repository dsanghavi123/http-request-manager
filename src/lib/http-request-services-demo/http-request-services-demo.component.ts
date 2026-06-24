import { Component, Inject, Input, OnInit } from '@angular/core';

import { CONFIG_SETTINGS_TOKEN } from '../models/config-token.model';
import { ConfigOptions } from '../models/config-options.model';
import { UserData } from './request-manager-ws-demo/models/user-data.model';

@Component({
    selector: 'app-http-request-services-demo',
    templateUrl: './http-request-services-demo.component.html',
    styleUrls: ['./http-request-services-demo.component.scss'],
    standalone: false
})
export class HttpRequestServicesDemoComponent implements OnInit {

  @Input() wsServer = ''
  @Input() jwtToken = ''
  @Input() server = 'http:'
  @Input() user?: UserData
  @Input() path: string[] = ['ai','tests'];

  @Input() adapter?: Function
  @Input() mapper?: Function

  requestTypes = [
    { name: "Http Service", value: 'http_service' },
    // { name: "Http Signals Service", value: 'http_signals_service', new: true },
    { name: "Http State Service", value: 'http_state_service' },
    { name: "Http State Service - Websockets", value: 'http_state_service_ws', new: false },
    { name: "File Upload Demo", value: 'file_upload_demo', new: true, divider: true },
    { name: "Database Service", value: 'database_service', divider: true, disabled: false },
    { name: "Local Storage Service", value: 'local_storage_service' },
    // { name: "Local Signals Storage Service", value: 'local_storage_signals_service', new: true },
    { name: "Store State Manager Service", value: 'store_state_manager', new: true },
    { name: "Basic Http Service", value: 'basic_http_service', divider: true },
  ]

  selectedService = this.requestTypes[1].value //menu selection default

  injectionOptions?: ConfigOptions

  constructor(
    @Inject(CONFIG_SETTINGS_TOKEN) private configOptions?: ConfigOptions
  ) { }

  ngOnInit() { 
    if(this.configOptions) this.injectionOptions = this.configOptions
  }

  onSelected(type: number) {
    this.selectedService = this.requestTypes[type].value
  }

}
