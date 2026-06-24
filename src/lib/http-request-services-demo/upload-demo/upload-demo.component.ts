import { Component, OnInit, OnDestroy, inject } from '@angular/core'
import { ApiRequest, HTTPManagerService } from '../../'
import { ToastMessageService } from '@HDCA-ANALYTICS/toast-message'
import { ToastColors } from '@HDCA-ANALYTICS/toast-message'
import { UploadStateModel } from './models/upload-state.model'

@Component({
  selector: 'lib-upload-demo',
  templateUrl: './upload-demo.component.html',
  styleUrls: ['./upload-demo.component.scss'],
  standalone: false
})
export class UploadDemoComponent implements OnInit, OnDestroy {

  private httpManager = inject(HTTPManagerService)
  private toastService = inject(ToastMessageService)

  uploadState = UploadStateModel.adapt()

  allowedTypes = ['image/jpeg', 'image/png']
  maxFileSize = 40 * 1024 * 1024 // 40MB

  ngOnInit(): void {
    // Initialize component
  }

  ngOnDestroy(): void {
    // Clean up subscriptions
  }

  onFileSelected(event: Event): void {
    const input = event.target as HTMLInputElement
    const files = input.files

    if (!files || files.length === 0) {
      return
    }

    this.uploadState.selectedFiles = []
    this.uploadState.errorMessage = null

    for (let i = 0; i < files.length; i++) {
      const file = files[i]
      const validationError = this.validateFile(file)

      if (validationError) {
        this.uploadState.errorMessage = validationError
        continue
      }

      this.uploadState.selectedFiles.push(file)
    }

    if (this.uploadState.selectedFiles.length === 0 && !this.uploadState.errorMessage) {
      this.uploadState.errorMessage = 'Please select at least one valid file (JPG or PNG)'
    }
  }

  validateFile(file: File): string | null {
    // Check file type
    if (!this.allowedTypes.includes(file.type)) {
      return `File "${file.name}" is not a valid type. Only JPG and PNG files are allowed.`
    }

    // Check file size
    if (file.size > this.maxFileSize) {
      return `File "${file.name}" exceeds maximum size of 10MB.`
    }

    return null
  }

  clearSelection(): void {
    this.uploadState.selectedFiles = []
    this.uploadState.errorMessage = null
    this.uploadState.successMessage = null
    this.uploadState.progress = 0
    this.uploadState.currentFile = null
  }

  startUpload(): void {
    if (this.uploadState.selectedFiles.length === 0) {
      this.uploadState.errorMessage = 'Please select at least one file to upload'
      return
    }

    if (this.uploadState.errorMessage) {
      return
    }

    this.uploadState.isUploading = true
    this.uploadState.progress = 0
    this.uploadState.errorMessage = null
    this.uploadState.successMessage = null

    const options = ApiRequest.adapt({
      server: 'gtlcApi',
      path: ['uploader'],
      uploadFieldName: 'files',
      allowedTypes: this.allowedTypes,
      maxFileSize: this.maxFileSize
    })

    this.httpManager.uploadRequest<any>(this.uploadState.selectedFiles, options, ['upload'])
    .subscribe({
      next: (response) => {
        this.uploadState.progress = 100
        this.uploadState.successMessage = `Successfully uploaded ${this.uploadState.selectedFiles.length} file(s)`
        this.toastService.toastMessage({
          message: this.uploadState.successMessage || '',
          color: ToastColors.SUCCESS
        })
        this.uploadState.isUploading = false
      },
      error: (error: any) => {
        this.uploadState.errorMessage = error.message || 'Upload failed. Please try again.'
        this.toastService.toastMessage({
          message: this.uploadState.errorMessage || '',
          color: ToastColors.ERROR
        })
        this.uploadState.isUploading = false
        this.uploadState.progress = 0
      }
    })
  }

  getFileSizeString(size: number): string {
    if (size < 1024) {
      return `${size} bytes`
    } else if (size < 1024 * 1024) {
      return `${(size / 1024).toFixed(1)} KB`
    } else {
      return `${(size / (1024 * 1024)).toFixed(1)} MB`
    }
  }
}
