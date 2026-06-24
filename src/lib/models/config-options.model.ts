import { ConfigHTTPOptions } from "./config-http-options.model";
import { LocalStorageOptions } from "./config-local-storage-options.model";

export interface ConfigOptionsInterface {
  httpRequestOptions?: ConfigHTTPOptions
  LocalStorageOptions?: LocalStorageOptions
  // DatabaseOptions: any
}

export class ConfigOptions implements ConfigOptionsInterface {

  constructor(
    public httpRequestOptions?: ConfigHTTPOptions,
    public LocalStorageOptions?: LocalStorageOptions,
    // public DatabaseOptions?: any,
  ) {}

  static adapt(item?: any): ConfigOptions {
    return new ConfigOptions(
      (item?.httpRequestOptions) ? ConfigHTTPOptions.adapt(item.httpRequestOptions) : undefined,
      (item?.LocalStorageOptions) ? LocalStorageOptions.adapt(item.LocalStorageOptions) : undefined,
      // item?.DatabaseOptions,
    )

  }

}
