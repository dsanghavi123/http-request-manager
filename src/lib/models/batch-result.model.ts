export interface BatchResultInterface<T = any> {
  request: any;
  success: boolean;
  data?: T;
  error?: any;
  index: number;
  timestamp: number;
}

export class BatchResult<T = any> implements BatchResultInterface<T> {
  constructor(
    public request: any,
    public success: boolean,
    public data?: T,
    public error?: any,
    public index: number = 0,
    public timestamp: number = Date.now(),
  ) {}

  static adapt<T>(item?: any): BatchResult<T> {
    return new BatchResult<T>(
      item?.request,
      item?.success ?? false,
      item?.data,
      item?.error,
      item?.index ?? 0,
      item?.timestamp ?? Date.now(),
    );
  }
}
