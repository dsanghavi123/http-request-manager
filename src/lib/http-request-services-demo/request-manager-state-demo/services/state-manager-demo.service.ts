import { Injectable } from '@angular/core';

import { DataType, DatabaseStorage } from '../../../models';
import { HTTPManagerStateService } from '../../../services/request-manager-state-service/http-manager-state.store';
import { ApiRequest } from '../../../services/request-manager-state-service/models/api-request.model';
import { RequestOptions } from '../../../services/request-manager-state-service/models/request-options.model';

import { ClientInfo } from '../../request-manager-demo/models/sample-client-info';
import { ClientInfoMapper } from '../../request-manager-demo/models/sample-mapper-client-info';

@Injectable()
export class StateManagerDemoService extends HTTPManagerStateService<any> {

  constructor() {
    super(
      ApiRequest.adapt({
        server: "",
        path: [],
        headers: {},
        adapter: ClientInfo.adapt,
        mapper: ClientInfoMapper.adapt,
        stream: false,
      }),
      DataType.ARRAY,
      DatabaseStorage.adapt()
    )
  }

  setAPIOptions(apiOptions: ApiRequest, dataType: DataType, database?: DatabaseStorage) {
    this.setApiRequestOptions(apiOptions, dataType, database)
  }

  getClients(options?: RequestOptions) {

    // const headers = {
    //   auth: "sample-auth-token"
    // }
    // const sampleOptions = RequestOptions.adapt({ path: ["id", 12], headers, sample: true })
    this.fetchRecords(options)

  }

  createClient(data: any) {

    // const headers = {
    //   auth: "sample-auth-token"
    // }

    // const sampleOptions = RequestOptions.adapt({ path: ["id", 12], headers, sample: true })
    this.createRecord(data)

  }

  updateClient(data: ClientInfo) {

    // const headers = {
    //   auth: "sample-auth-token"
    // }
    data.id = 1031
    const sampleOptions = RequestOptions.adapt({ path: [data.id] })
    this.updateRecord(data, sampleOptions)

  }

  deleteClient(data: ClientInfo) {

    // const headers = {
    //   auth: "sample-auth-token"
    // }

    data.id = 1031
    const sampleOptions = RequestOptions.adapt({ path: [data.id] })
    this.deleteRecord(sampleOptions)

  }

  streamRequest(options?: RequestOptions) {
    console.log('[DEMO SERVICE] streamRequest called')

    const headers = {
      auth: "sample-auth-token"
    }

    console.log('[DEMO SERVICE] Calling fetchStream with headers:', headers)
    this.fetchStream(options)

  }

  sendWsMessage(channel: string, method: string, path: (string | number)[]) {
    const message = {
      sessionId: null,
      content: {
        method,
        path
      }
    }
    const channels = channel ? [channel] : undefined
    this.wsMessaging(message, channels)
  }

}
