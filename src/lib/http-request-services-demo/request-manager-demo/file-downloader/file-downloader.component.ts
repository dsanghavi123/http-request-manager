import { Component, EventEmitter, Input, OnInit, Output, ViewEncapsulation } from '@angular/core';
import { catchError, distinctUntilChanged, finalize } from 'rxjs/operators';

import { ToastColors, ToastDisplay } from '@HDCA-ANALYTICS/toast-message';

import { DownloadLabels } from './models/download-labels-model';
import { HTTPManagerService } from '../../../services/request-manager-services/http-manager.service';
import { ApiRequest } from '../../../services/request-manager-state-service/models/api-request.model';
import { Subscription, throwError } from 'rxjs';

@Component({
    selector: 'app-file-downloader',
    templateUrl: './file-downloader.component.html',
    styleUrls: ['./file-downloader.component.scss'],
    encapsulation: ViewEncapsulation.None,
    standalone: false
})
export class FileDownloaderComponent extends HTTPManagerService<any> implements OnInit {

  @Input() delayError = 3
  @Input() apiRequest: ApiRequest = ApiRequest.adapt()
  @Input() displayErrorMessage = false

  @Input() saveFileAs?: string

  _labels = DownloadLabels.adapt()
  @Input() set labels(value: DownloadLabels) {
    this._labels = (value) ? DownloadLabels.adapt(value) : DownloadLabels.adapt()
  }

  active = false

  subscription = new Subscription()

  get labels() {
    return this._labels
  }

  @Output() completed = new EventEmitter<void>()
  @Output() failed = new EventEmitter<string>()

  @Input() disabled = false

  constructor() {
    super()
  }

  ngOnInit() {

  }

  onDownloadStreaming() {

    if (this.active) return;
    this.active = true;

    return this.downloadRequest(this.apiRequest, [])
      .pipe(
        distinctUntilChanged(),
        catchError((err) => {

          this.onError(err.message)
          this.active = false
          this.failed.emit(err)

          return throwError(() => err)

        }),
        finalize(() => {
          if (!this.active) return
          this.active = false
          this.completed.emit()
        })
      )
      .subscribe()
  }


  onError(message: string) {

    if(!message || !this.displayErrorMessage) return

    const display = ToastDisplay.adapt({
      message,
      action: 'Ok',
      color: ToastColors.ERROR,
      icon: 'error',
    });

    this.active = false

    this.toastMessage.toastMessage(display);

  }

  OnDestroy() {
    this.subscription.unsubscribe()
  }

}
