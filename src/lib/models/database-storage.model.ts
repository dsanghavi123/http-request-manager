export interface DatabaseStorageInterface {
  table: string
  expiresIn: string
}

export class DatabaseStorage implements DatabaseStorageInterface {

  constructor(
    public table = '',
    public expiresIn: '',
  ) {}

  static adapt(item?: any): any {

    if(!item?.table) return

    return new DatabaseStorage(
      item?.table,
      item?.expiresIn,
    )

  }

}
