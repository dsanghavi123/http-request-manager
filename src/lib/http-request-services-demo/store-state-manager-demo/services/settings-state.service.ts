import { Injectable } from '@angular/core';

import { map } from 'rxjs';

import { SettingOptions } from '../../../services/local-storage-manager-service/models/setting-options.model';
import { StorageType } from '../../../services/local-storage-manager-service/models/storage-type.enum';
import { StoreStateManagerService, StateStorageOptions } from '../../../services/store-state-manager-service';
import { Settings } from '../models/settings.model';


@Injectable()
export class SettingsStateService extends StoreStateManagerService {

  constructor() {

    super(
      StateStorageOptions.adapt({
      store: 'sampleStore',
      options: SettingOptions.adapt({
        storage: StorageType.SESSION,
        encrypted: false
      }),
      model: Settings.adapt,
    }
  ))

  }

  updateEnum_1(value: any) {
    this.updateData(value)
  }

  updateEnum_2(value: any) {
    this.updateData(value)
  }

  getEnum(key: string) {
    return this.data$.pipe(
      map(item => item[key])
    )
  }

  getEnum_1() {
    return this.data$.pipe(
      map(item => item?.enum_1)
    )
  }

}
