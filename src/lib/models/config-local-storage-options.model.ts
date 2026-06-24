import { SettingOptions } from "../services"

export interface LocalStorageOptionsInterface {
  storageName?: string
  storageSettingsName?: string
  options?: SettingOptions,
}

export class LocalStorageOptions implements LocalStorageOptionsInterface {

  constructor(
    public storageName?: string,
    public storageSettingsName?: string,
    public options?: SettingOptions,
  ) {}

  static adapt(item?: any): LocalStorageOptions {

    return new LocalStorageOptions(
      (item?.storageName) ? item.storageName : 'storage',
      (item?.storageSettingsName) ? item.storageSettingsName : 'global-storage',
      (item?.options) ? SettingOptions.adapt(item.options) : SettingOptions.adapt(),
    )

  }

}
