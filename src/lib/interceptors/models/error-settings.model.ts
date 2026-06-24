export interface ErrorDisplaySettingsInterface {
  displayTime: number
  position: string
}

export class ErrorDisplaySettings implements ErrorDisplaySettingsInterface {

  constructor(
    public displayTime = 3 * 1000,
    public position = 'top'
  ) {}

  static adapt(item?: any): ErrorDisplaySettings {

    return new ErrorDisplaySettings(
      (item?.displayTime) ? item.displayTime * 1000 : 3 * 1000,
      item?.position,
    )

  }

}
