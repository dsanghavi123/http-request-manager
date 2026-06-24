import { App } from "./app.model"
import { AppSession } from "./app-session.model"

export interface GetSampleInterface {
  application: App,
  session: AppSession
}

export class GetSample implements GetSampleInterface {

  constructor(
    public application = App.adapt(),
    public session = AppSession.adapt(),
  ) {}

  static adapt(item?: any) {
    
    return new GetSample(
      (item?.application) ? App.adapt(item.application) : App.adapt(),
      (item?.session) ? AppSession.adapt(item.session) : AppSession.adapt(),
    )

  }

}
