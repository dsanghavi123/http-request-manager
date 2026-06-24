export interface StateOperationResultInterface {
  success: boolean;
  operation: 'CREATE' | 'UPDATE' | 'DELETE';
  key?: string;
  value?: any;
  timestamp: number;
  error?: string;
}

export class StateOperationResult implements StateOperationResultInterface {
  constructor(
    public success: boolean = false,
    public operation: 'CREATE' | 'UPDATE' | 'DELETE' = 'UPDATE',
    public key?: string,
    public value?: any,
    public timestamp: number = Date.now(),
    public error?: string,
  ) {}

  static adapt(item?: any): StateOperationResult {
    return new StateOperationResult(
      item?.success ?? false,
      item?.operation || 'UPDATE',
      item?.key,
      item?.value,
      item?.timestamp || Date.now(),
      item?.error,
    );
  }
}
