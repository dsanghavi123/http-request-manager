import { RetryOptions } from "../../request-manager-services"

export interface WSOptionsInterface {
    id: string,
    wsServer: string,
    jwtToken: string,
    permissions?: string[],
    channels?: string[],
    wsUpdateChannels?: string[],
    user?: any,
    retry?: RetryOptions
}

export class WSOptions implements WSOptionsInterface {

  constructor(
    public id: string = '',
    public wsServer: string = '',
    public jwtToken: string = '',
    public permissions?: string[],
    public channels?: string[],
    public wsUpdateChannels?: string[],
    public user?: any,
    public retry?: RetryOptions
  ) {}

  static adapt(item?: any): WSOptions {

    return new WSOptions(
      item?.id,
      item?.wsServer,
      item?.jwtToken,
      (item?.permissions) ? item.permissions.split(',').map((p: string) => p.trim()) : [],
      item?.channels,
      item?.wsUpdateChannels,
      item?.user,
      item?.retry
    )

  }

}
