export interface OperationResultInterface {
  success: boolean;
  operation: 'CREATE' | 'UPDATE' | 'DELETE';
}

export class OperationResultModel implements OperationResultInterface {
  constructor(
    public success: boolean = false,
    public operation: 'CREATE' | 'UPDATE' | 'DELETE' = 'UPDATE',
  ) {}

  static adapt(item?: any): OperationResultModel {
    return new OperationResultModel(
      item?.success ?? false,
      item?.operation || 'UPDATE',
    );
  }
}
