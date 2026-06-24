export interface UploadStateInterface {
  selectedFiles: File[]
  isUploading: boolean
  progress: number
  currentFile: string | null
  errorMessage: string | null
  successMessage: string | null
}

export class UploadStateModel implements UploadStateInterface {
  constructor(
    public selectedFiles: File[] = [],
    public isUploading: boolean = false,
    public progress: number = 0,
    public currentFile: string | null = null,
    public errorMessage: string | null = null,
    public successMessage: string | null = null
  ) {}

  static adapt(item?: any): UploadStateModel {
    return new UploadStateModel(
      Array.isArray(item?.selectedFiles) ? item.selectedFiles : [],
      item?.isUploading ?? false,
      item?.progress ?? 0,
      item?.currentFile ?? null,
      item?.errorMessage ?? null,
      item?.successMessage ?? null
    )
  }
}
