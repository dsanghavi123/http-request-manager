import { RetryOptions } from "../../request-manager-services"
import { WSOptions } from "./ws-options.model"
import { StreamType } from "./stream-type.enum"

export interface ApiRequestInterface {
  server: string
  path?: any[]
  headers?: any
  adapter?: any
  mapper?: any
  polling?: number // seconds (undefined | 0 = none)
  retry?: RetryOptions
  stream?: boolean
  streamType?: StreamType
  displayError?: boolean
  displaySuccess?: boolean
  successMessage?: string
  errorMessage?: string
  saveAs?: string
  fileContentHeader?: string
  ws?: WSOptions // Websocket Options
  env?: string // Environment for WebSocket channel naming
  uploadFiles?: File | File[]
  uploadFieldName?: string
  uploadHttpMethod?: 'POST' | 'PUT'
  allowedTypes?: string[]
  maxFileSize?: number
  maxTotalSize?: number
}

export class ApiRequest implements ApiRequestInterface {
  constructor(
    public server = '',
    public path?: any[],
    public headers?: any,
    public adapter?: any,
    public mapper?: any,
    public polling?: number,
    public retry?: RetryOptions,
    public stream?: boolean,
    public streamType?: StreamType,
    public displayError?: boolean,
    public displaySuccess?: boolean,
    public successMessage?: string,
    public errorMessage?: string,
    public saveAs?: string,
    public fileContentHeader?: string,
    public ws?: WSOptions,
    public env?: string,
    public uploadFiles?: File | File[],
    public uploadFieldName?: string,
    public uploadHttpMethod?: 'POST' | 'PUT',
    public allowedTypes?: string[],
    public maxFileSize?: number,
    public maxTotalSize?: number,
  ) {}

  static adapt(item?: any): ApiRequest {
    const server = Array.isArray(item?.server) ? item.server.join('/') : item?.server || '';
    return new ApiRequest(
      server,
      item?.path ? item.path : [],
      item?.headers ? item.headers : {},
      item?.adapter,
      item?.mapper,
      item?.polling ? Math.floor(item.polling) : 0,
      item?.retry ? RetryOptions.adapt(item.retry) : RetryOptions.adapt(),
      item?.stream ? item.stream : false,
      item?.streamType || StreamType.AI_STREAMING,
      item?.displayError ? item.displayError : false,
      item?.displaySuccess ? item.displaySuccess : false,
      item?.successMessage,
      item?.errorMessage,
      item?.saveAs,
      item?.fileContentHeader,
      item?.ws,
      item?.env || 'dev',
      item?.uploadFiles,
      item?.uploadFieldName,
      item?.uploadHttpMethod,
      Array.isArray(item?.allowedTypes) ? item.allowedTypes : [],
      item?.maxFileSize,
      item?.maxTotalSize,
    );
  }
}
