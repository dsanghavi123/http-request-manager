export interface OIDCClientInterface {
  spiffe: string
  id: number
  first_name: string
  last_name: string
  email: string
}

export class OIDCClient implements OIDCClientInterface {

  constructor(
    public spiffe: string = '',
    public id: number = 0,
    public first_name: string = '',
    public last_name: string = '',
    public email: string = '',
  ) {}

  static adapt(item?: any): OIDCClient {

    return new OIDCClient(
      item?.spiffe,
      item?.id,
      item?.first_name,
      item?.last_name,
      item?.email,
    )

  }

}
