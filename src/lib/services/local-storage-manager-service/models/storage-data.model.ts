export interface StorageDataInterface {
  id?: string
  data?: any
}

export class StorageData implements StorageDataInterface {

  constructor(
    public id?: string,
    public data?: any,
  ) {}

  static adapt(item?: any): StorageData {

    return new StorageData(
      (item?.id) ? item.id : crypto.randomUUID(),
      (item?.data) ? item.data : null
    )

  }

}


