export interface ClientInfoInterface {
  domain: string
  service: string
  id: number
  name: string
}

export class ClientInfo implements ClientInfoInterface {

  constructor(
    public domain = '',
    public service = '',
    public id = 0,
    public name = '',
  ) {}

  static adapt(item?: any): ClientInfo {

    return new ClientInfo(
      item?.domain,
      item?.service,
      item?.id,
      (item?.first_name || item?.last_name) ? `${item?.first_name} ${item?.last_name}` : '',
    )

  }

}


