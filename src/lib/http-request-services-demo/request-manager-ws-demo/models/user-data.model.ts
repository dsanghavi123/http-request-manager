import { RandomPaletteColor } from "../../../services/utils/random-color.utils"

export interface UserDataInterface {
  ldap: string
  name: string
  email: string
  color: string
}

export class UserData implements UserDataInterface {

  constructor(
    public ldap = '',
    public name = '',
    public email = '',
    public color = RandomPaletteColor(),
  ) {}

  static adapt(item?: any): UserData {

    const userName = `${item?.first_name} ${item?.last_name}`

    return new UserData(
      item?.ldap,
      userName,
      item?.email,
      item?.color,
    )

  }

}
