export interface InvalidFileInfoInterface {
  fileName: string;
  fileSize: number;
  fileType: string;
  errors: string[];
}

export class InvalidFileInfoModel implements InvalidFileInfoInterface {
  constructor(
    public fileName: string = '',
    public fileSize: number = 0,
    public fileType: string = '',
    public errors: string[] = []
  ) {}

  static adapt(item?: any): InvalidFileInfoModel {
    return new InvalidFileInfoModel(
      item?.fileName,
      item?.fileSize,
      item?.fileType,
      Array.isArray(item?.errors) ? item.errors : []
    );
  }
}

export interface UploadValidationErrorInterface {
  invalidFiles: InvalidFileInfoModel[];
  validFilesCount: number;
  totalFilesCount: number;
}

export class UploadValidationErrorModel implements UploadValidationErrorInterface {
  constructor(
    public invalidFiles: InvalidFileInfoModel[] = [],
    public validFilesCount: number = 0,
    public totalFilesCount: number = 0
  ) {}

  static adapt(item?: any): UploadValidationErrorModel {
    return new UploadValidationErrorModel(
      Array.isArray(item?.invalidFiles) ? item.invalidFiles.map((f: any) => InvalidFileInfoModel.adapt(f)) : [],
      item?.validFilesCount,
      item?.totalFilesCount
    );
  }
}
