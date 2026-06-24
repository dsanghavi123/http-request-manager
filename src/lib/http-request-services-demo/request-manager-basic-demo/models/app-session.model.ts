import { App } from "./app.model"

export interface AppSessionInterface {
    cfid: string,
    sessionid: string,
    urltoken: string,
    cftoken: string,
}

export class AppSession implements AppSessionInterface {

  constructor(
    public cfid = '',
    public sessionid = '',
    public urltoken = '',
    public cftoken = '',
  ) {}

  static adapt(item?: any): AppSession {

    return new AppSession(
      item?.cfid,
      item?.sessionid,
      item?.urltoken,
      item?.cftoken,
    )

  }

}
