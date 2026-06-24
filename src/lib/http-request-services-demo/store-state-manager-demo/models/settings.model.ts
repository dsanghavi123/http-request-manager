export interface SettingsInterface {
  enum_1: any
  enum_2: any
  enum_3: any
  enum_4: any
}

export class Settings implements SettingsInterface {

  constructor(
    public enum_1 = [],
    public enum_2 = [],
    public enum_3 = [],
    public enum_4 = [],
  ) {}

  static adapt(item?: any): Settings {

    return new Settings(
      item?.enum_1,
      item?.enum_2,
      item?.enum_3,
      item?.enum_4,
    )

  }

}
