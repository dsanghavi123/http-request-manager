import { RetryOptions } from "./retry-options.model"

export interface ConfigHTTPOptionsInterface {
  server: string
  path?: any[]
  headers?: any
  polling?: number // seconds (undefined | 0 = none)
  retry?: RetryOptions
  stream?: boolean
  displayError?: boolean
  displaySuccess?: boolean
}

export class ConfigHTTPOptions implements ConfigHTTPOptionsInterface {

  constructor(
    public server = '',
    public path?: any[],
    public headers?: any,
    public polling?: number,
    public retry?: RetryOptions,
    public stream?: boolean,
    public displayError?: boolean,
    public displaySuccess?: boolean,
  ) {}

  static adapt(item?: any): ConfigHTTPOptions {

    const server = Array.isArray(item?.server) ? item.server.join('/') : item?.server || '';
    const retryOptions = item?.retry ? RetryOptions.adapt(item.retry) : RetryOptions.adapt();

    return new ConfigHTTPOptions(
      server,
      (item?.path) ? item.path : [],
      (item?.headers) ? item.headers : {},
      item?.polling ? Math.floor(item.polling) : 0,
      retryOptions,
      (item?.stream) ? item.stream : false,
      (item?.displayError) ? item.displayError : false,
      (item?.displaySuccess) ? item.displaySuccess : false,
    )

  }

}
