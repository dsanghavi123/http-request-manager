export interface ClientInfoMapperInterface {
  id: number
  first_name: string
  last_name: string
  email: string
}

export class ClientInfoMapper implements ClientInfoMapperInterface {

  constructor(
    public id = 0,
    public first_name = '',
    public last_name = '',
    public email = '',
  ) {}

  static adapt(item?: any): ClientInfoMapper {

    const first_name = (item?.name) ? item.name.split(' ')[0] : ''
    const last_name = (item?.name) ? item.name.split(' ')[1] : ''

    return new ClientInfoMapper(
      item?.id,
      first_name,
      last_name,
      item?.email,
    )

  }

}


