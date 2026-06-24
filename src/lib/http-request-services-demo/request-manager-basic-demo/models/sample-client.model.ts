export interface ClientDataInterface {
  id: string|number
  name: string
  domain: string
  service: string
  spiffe: string
  secret: string
  created: number
  modified: number
  icon: string
  imageFile: string
  email: string
}

export class ClientData implements ClientDataInterface {

  constructor(
    public id: string|number = 0,
    public name = '',
    public domain = '',
    public service = '',
    public spiffe = '',
    public secret = '',
    public created = 0,
    public modified = 0,
    public icon = '',
    public imageFile = '',
    public email = '',
  ) {}

  static adapt(item?: any): ClientData {

    return new ClientData(
      item?.id,
      item?.name,
      item?.domain,
      item?.service,
      item?.spiffe,
      item?.secret,
      item?.created,
      item?.modified,
      item?.icon,
      item?.imageFile,
      item?.email,
    )

  }

}
