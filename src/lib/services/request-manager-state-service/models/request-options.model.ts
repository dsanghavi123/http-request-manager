export interface RequestOptionsInterface {
    path: any[],
    headers: any,
  forceRefresh?: boolean,
  ignoreQueryParams?: string[],
  queryParamsExpiresIn?: string | number,
}

export class RequestOptions implements RequestOptionsInterface {

  constructor(
    public path: any[] = [],
    public headers = {},
    public forceRefresh?: boolean,
    public ignoreQueryParams?: string[],
    public queryParamsExpiresIn?: string | number,
  ) {}

  static adapt(item?: any): RequestOptions {

    return new RequestOptions(
      item?.path,
      item?.headers,
      item?.forceRefresh,
      Array.isArray(item?.ignoreQueryParams) ? item.ignoreQueryParams : [],
      item?.queryParamsExpiresIn,
    )

  }

}
