export interface ParsingResultInterface<T = any> {
  success: boolean;
  data?: T[];
  error?: string;
}

export class ParsingResultModel<T = any> implements ParsingResultInterface<T> {
  constructor(
    public success: boolean = false,
    public data?: T[],
    public error?: string
  ) {}

  static adapt<T = any>(item?: any): ParsingResultModel<T> {
    return new ParsingResultModel<T>(
      item?.success,
      Array.isArray(item?.data) ? item.data : undefined,
      item?.error
    );
  }
}
