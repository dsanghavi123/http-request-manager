import { StorageOption } from "./storage-option.model"

export interface GlobalStoreOptionsInterface {
  encryption?: boolean
  expiresIn?: string
  expires?: number
  stores: StorageOption[]|null
}

export class GlobalStoreOptions implements GlobalStoreOptionsInterface {

  constructor(
    public encryption = false,
    public expiresIn?: string,
    public expires?: number,
    public stores: StorageOption[]|null = [],
  ) {}

  static adapt(item?: any): GlobalStoreOptions {

    return new GlobalStoreOptions(
      (item?.encryption) ? item.encryption : false,
      (item?.expiresIn) ? item.expiresIn : '',
      (item?.expires) ? item.expires : 0,
      (item?.stores) ? item.stores.map((item: any) => StorageOption.adapt(item)) : []
    )

  }

}
