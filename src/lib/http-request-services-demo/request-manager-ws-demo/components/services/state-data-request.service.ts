import { Injectable } from '@angular/core';
import { RandomNumber } from '../../../../services/utils/encryption/random';
import { RetryOptions, DataType, DatabaseStorage } from '../../../../models';

import { HTTPManagerStateService, ApiRequest, RequestOptions } from '../../../../services';

import { OIDCClient } from '../../models/oidc-client.model';
import { UserData } from '../../models/user-data.model';
import { ChannelMessage } from '../../../../services/ws-manager-service/models/channel-message.model';

@Injectable({
  providedIn: 'root'
})
export class StateDataRequestService extends HTTPManagerStateService<any> {

  attempts$ = this.wsRetryAttempts$
  nextRetry$ = this.wsNextRetry$

  path: (string|number)[] = ['ai','tests']

  constructor() {
    super(
        ApiRequest.adapt({
          server: '',
          retry: RetryOptions.adapt({
            times: 3,
            delay: 1,
          }),
          adapter: OIDCClient.adapt,
          ws: {
            id: ``,
            // wsChannels: ['allChannels'],
            // access: ['read,write,delete,update'],
            wsServer: '',
            jwtToken: '',
            user: UserData.adapt(),
            retry: RetryOptions.adapt({
              times: 3,
              delay: 10,
            }),
          }
        }),
        DataType.ARRAY,
        DatabaseStorage.adapt({
          table: 'ws_demo_data',
          expiresIn: '5mn',
        })
      )
    }

    updateConnection(
      server: string,
      wsServer: string,
      jwtToken: string,
      user: any,
      path: (string|number)[] = [],
    ) {

      this.path = path

      this.setApiRequestOptions({
          server,
          retry: RetryOptions.adapt({
            times: 3,
            delay: 1,
          }),
          adapter: OIDCClient.adapt,
          ws: {
            id: this.path.join('/'),
            wsServer,
            jwtToken,
            user, // general info about user
            retry: RetryOptions.adapt({
              times: 3,
              delay: 10,
            }),
          }
        })

    }

    addData() {

      const num = RandomNumber(1000, 9999)

      const newData =     {
          "spiffe": `sample.com/developer/${num}`,
          "last_name": "boni",
          "email": "mikeboni@hotmail.com",
          "first_name": "mike"
      }

      this.createRecord(newData, RequestOptions.adapt({ path: this.path }) )

    }

    sendMessage(data: ChannelMessage) {
      console.log('sendMessage', data)
      this.wsMessaging(data)
    }

    getData() {
      this.fetchRecords(RequestOptions.adapt({ path: this.path }) )
    }

    updateData(data: any) {
      const sampleOptions = RequestOptions.adapt({ path: [...this.path, data.id] })
      console.log('updateData', sampleOptions)
      this.updateRecord(data, sampleOptions)

    }

    deleteData(data: any) {
      const sampleOptions = RequestOptions.adapt({ path: [...this.path, data.id] })
      console.log('deleteData', sampleOptions)
      this.deleteRecord(sampleOptions)
    }

}
