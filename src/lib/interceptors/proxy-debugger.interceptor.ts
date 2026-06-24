import { Inject, Injectable, InjectionToken, Optional } from '@angular/core';
import { HttpInterceptor, HttpRequest, HttpHandler, HttpEvent } from '@angular/common/http';
import { Observable } from 'rxjs';

export const PROXY_CONFIG = new InjectionToken<Record<string, any>>('PROXY_CONFIG');

@Injectable()
export class ProxyDebuggerInterceptor implements HttpInterceptor {

  constructor(@Optional() @Inject(PROXY_CONFIG) private proxyConfig: Record<string, any>) {}

  intercept(req: HttpRequest<any>, next: HttpHandler): Observable<HttpEvent<any>> {

    if (!this.proxyConfig) {
      return next.handle(req);
    }

    const headers = req.headers.keys().reduce((acc, key) => {
      acc[key] = req.headers.get(key) || '';
      return acc;
    }, {} as Record<string, string>);

    for (const proxyPath in this.proxyConfig) {
      if (this.proxyConfig.hasOwnProperty(proxyPath)) {
        const proxyDetails = this.proxyConfig[proxyPath];
        const regex = new RegExp('^' + proxyPath.replace('/', '').replace('*', '(.*)'));

        if (regex.test(req.url)) {
          const target = proxyDetails.target;
          const endpoint = req.url.replace(regex, '$1');
          const actualPath = target + '/' + endpoint;

          console.log('Request Proxied:', {
            requestUrl: req.url,
            requestPayload: req.body,
            headers: headers,
            proxyPath: proxyPath,
            actualPath: actualPath,
          });
        }
      }
    }

    return next.handle(req);
  }
}
