import { SettingOptions } from "./setting-options.model"

export interface StorageOptionInterface {
  id?: string
  name: string
  data?: any
  options?: SettingOptions
}

export class StorageOption implements StorageOptionInterface {

  constructor(
    public id?: string,
    public name: string = 'untitled',
    public data?: any,
    public options?: SettingOptions,
  ) {}

  static adapt(item?: any): StorageOption {

    return new StorageOption(
      (item?.id) ? item.id : crypto.randomUUID(),
      (item?.name) ? item.name.toLowerCase() : 'untitled',
      item?.data,
      (item?.options) ? SettingOptions.adapt(item.options) : SettingOptions.adapt(),
    )

  }

}


