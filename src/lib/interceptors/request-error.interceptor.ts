import { inject, Injectable } from '@angular/core'
import { HttpEvent, HttpHandler, HttpInterceptor, HttpRequest, HttpErrorResponse } from '@angular/common/http'
import { Observable, catchError, throwError } from 'rxjs'

import { ToastMessageService, ToastDisplay, ToastColors } from '@HDCA-ANALYTICS/toast-message'

@Injectable()
export class RequestErrorInterceptor implements HttpInterceptor {

  toastMessage = inject(ToastMessageService)

  intercept(req: HttpRequest<any>, next: HttpHandler): Observable<HttpEvent<any>> {

    return next.handle(req).pipe(

      catchError((error: HttpErrorResponse) => {

        const displayError = ToastDisplay.adapt({
          message: 'This is a toast message. This is an Error!!',
          action: 'OK',
          color: ToastColors.SUCCESS,
          icon: 'info',
          duration: 5 * 1000, //5 seconds
        })

        if (error.status >= 400 && error.status < 500) {

          displayError.color = ToastColors.WARN
          displayError.message = error.error || `${error.status}: ${error.statusText}`

          console.error('Client Error:', {
            status: error.status,
            message: error.message,
            error: error.error,
            text: error.statusText,
          })

          this.toastMessage.toastMessage(displayError)

        } else if (error.status >= 500) {

          displayError.color = ToastColors.ERROR
          displayError.message = error.error || `${error.status}: ${error.statusText}`

          console.error('Server Error:', {
            status: error.status,
            message: error.message,
            error: error.error,
            text: error.statusText,
          })

          this.toastMessage.toastMessage(displayError)

        }

        return throwError(() => error)

      })

    )
  }

}


