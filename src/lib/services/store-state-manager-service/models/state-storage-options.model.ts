import { SettingOptions } from "../../local-storage-manager-service";

export interface StateStorageOptionsInterface {
  store?: string;
  options?: SettingOptions;
  model?: (state: any) => any;
}

export class StateStorageOptions implements StateStorageOptionsInterface {

  constructor(
    public store?: string,
    public options?: SettingOptions,
    public model?: (state: any) => any
  ) {}

  static adapt(item?: any): StateStorageOptions {
    return new StateStorageOptions(
      item?.store ?? 'temp',
      item?.options ? SettingOptions.adapt(item.options) : SettingOptions.adapt(),
      item?.model
    );
  }
}
