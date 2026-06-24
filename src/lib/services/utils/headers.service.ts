import { HttpHeaders } from '@angular/common/http';
import { Injectable } from '@angular/core';

@Injectable({
  providedIn: 'root'
})
export class HeadersService {

  headers = {}

  generateHeaders(headers?: Record<string, string>): { headers: HttpHeaders } {

    const allHeaders = headers ? { ...this.headers, ...headers } : {}
    return { headers: new HttpHeaders(allHeaders) }

  }

}
