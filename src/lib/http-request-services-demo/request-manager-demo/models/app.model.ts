export interface AppInterface {
  applicationName: string
}

export class App implements AppInterface {

  constructor(
    public applicationName = ''
  ) {}

  static adapt(item?: any): App {

    return new App(
      item?.applicationName,
    )

  }

}
