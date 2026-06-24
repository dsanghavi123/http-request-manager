import { Injectable } from '@angular/core';
import { HttpRequest, HttpHandler, HttpEvent, HttpInterceptor } from '@angular/common/http';
import { Observable, Subscription } from 'rxjs';
import { LangChangeEvent, TranslateService } from '@ngx-translate/core';

@Injectable()
export class RequestHeadersInterceptor implements HttpInterceptor {

  subscriptions = new Subscription()
  language = 'en-CA'

  get currentDate() {

    const date = new Date()

    const year = date.getFullYear()
    const month = String(date.getMonth() + 1).padStart(2, '0')
    const day = String(date.getDate()).padStart(2, '0')

    return `${year}-${month}-${day}`

  }

  constructor(
    private translate: TranslateService
  ) {
    this.subscriptions.add(
      this.translate.onLangChange
      .subscribe((params: LangChangeEvent) => {
          this.language = `${params.lang}-CA`
      })
    )
  }

  intercept(request: HttpRequest<any>, next: HttpHandler): Observable<HttpEvent<any>> {

    // Don't override Content-Type for FormData (file uploads) — let browser set multipart/form-data
    const skipContentType = request.body instanceof FormData;

    request = request.clone({
      setHeaders: {
        ...(skipContentType ? {} : { 'Content-Type': 'application/json' }),
        'Accept-Language': this.language || 'en-CA',
        'Current-Date': this.currentDate
      }
    })

    return next.handle(request)

  }

  ngOnDestroy() {
    this.subscriptions.unsubscribe()
  }
}

