import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';

import { DownloadFileComponent } from './download-file/download-file.component';
import { FileDownloaderComponent } from './file-downloader.component';

import { SpinnerComponent } from './spinner/spinner.component';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatButtonModule } from '@angular/material/button';

@NgModule({
  imports: [
    CommonModule,
    MatIconModule,
    MatProgressSpinnerModule,
    MatButtonModule,
  ],
  declarations: [
    SpinnerComponent,
    DownloadFileComponent,
    FileDownloaderComponent,
  ],
  exports: [
    FileDownloaderComponent
  ]
})
export class FileDownloaderModule { }
