import { Component, EventEmitter, Input, OnInit, Output, ViewEncapsulation } from '@angular/core';
import { ProgressSpinnerMode } from '@angular/material/progress-spinner';
import { Subscription, timer } from 'rxjs';

@Component({
    selector: 'app-download-file',
    templateUrl: './download-file.component.html',
    styleUrls: ['./download-file.component.scss'],
    encapsulation: ViewEncapsulation.None,
    standalone: false
})
export class DownloadFileComponent implements OnInit {

  private subscriptions = new Subscription();

  @Input() event?: Function;
  @Input() displayError = 3; // seconds
  @Input() diameter = 32;
  @Input() mode: ProgressSpinnerMode = 'determinate';
  @Input() isPending = false;

  @Input() active = false;
  @Input() disabled = false;

  @Output() error = new EventEmitter<void>();

  private _progress = 0;
  @Input() set progress(value: any) {
    this._progress = value ?? 0;
  }

  get progress() {
    return this._progress;
  }

  private _hasError = false;
  private errorTimerActive = false;

  @Input() set hasError(value: boolean | any) {

    this._hasError = !!value;

    if (this._hasError && !this.errorTimerActive) {
      this.errorTimerActive = true;
      this.active = false;
      this.error.emit()
      this.subscriptions.add(
        timer(this.displayError * 1000)
        .subscribe((err) => {
          this._hasError = false;
          this.errorTimerActive = false;
        })
      );
    }

  }

  get hasError() {
    return this._hasError;
  }

  ngOnInit() {}

  onAction() {
    this.isPending = false
    if (this.event) this.event()
  }

  ngOnDestroy() {
    this.subscriptions.unsubscribe()
  }
}
