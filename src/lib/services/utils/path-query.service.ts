import { Injectable } from '@angular/core';

@Injectable({
  providedIn: 'root'
})
export class PathQueryService {

  buildAPIPath(server: string|string[], params?: any[]|any) {

    server = (Array.isArray(server)) ? server.join('/') : server

    const pathObjects = (params) ? params.filter((path:any) => (!this.isObject(path))) : []
    const queryObjects = (params) ? params.filter((path:any) => (this.isObject(path))) : []

    const query = this.removeEmptyParams(queryObjects.reduce((r: any, c: any) => {
      Object.entries(c).forEach(([key, value]) => {
        r[key] = Array.isArray(value) ? value.join(',') : value
      })
      return r
    }, {}))

    let path = this.buildRestPath(server, pathObjects)

    return(Object.keys(query).length > 0) ? path + '?' + this.buildQueryPath(query) : path

  }

  private buildRestPath(server: string, params: any[]): string {
    server = (server) ? server : ''
    server = (server.charAt(0) === '/') ? server.substring(1) : server
    return this.cleanUrlPath(server +'/'+ params.join('/'))
  }

  private buildQueryPath(params: any): string {

    const searchParams = new URLSearchParams()

    for (const key in params) {

      if (Array.isArray(params[key])) {
        params[key].forEach((value: any) => searchParams.append(key, value));
      } else {
        searchParams.append(key, params[key]);
      }

    }

    return searchParams.toString()

  }

  private cleanUrlPath(str: string) {
    return str.replace(/([^:]\/)\/+/g, "$1").replace(/\/$/,'')
  }

  private isObject(val: any): boolean {
    return (val === null) ? false : ( (typeof val === 'function') || (typeof val === 'object') )
  }

  private removeEmptyParams = (obj: any): Record<string, any> =>
    Object.fromEntries(
      Object.entries(obj)
        .map(([key, value]) =>
          [key, value && typeof value === 'object' ? this.removeEmptyParams(value) : value]
        )
        .filter(([_, value]) => value !== undefined && value !== "")
    )

}
