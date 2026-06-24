export interface BatchOptionsInterface {
  mode?: 'sequential' | 'parallel';
  stopOnError?: boolean;
  concurrency?: number;
  ignoreErrors?: boolean;
  logErrors?: boolean;
  displaySuccess?: boolean;
  displayError?: boolean;
}

export class BatchOptions implements BatchOptionsInterface {
  constructor(
    public mode: 'sequential' | 'parallel' = 'sequential',
    public stopOnError: boolean = false,
    public concurrency: number = 3,
    public ignoreErrors: boolean = false,
    public logErrors: boolean = true,
    public displaySuccess?: boolean,
    public displayError?: boolean,
  ) {}

  static adapt(item?: any): BatchOptions {
    return new BatchOptions(
      item?.mode ?? 'sequential',
      item?.stopOnError ?? false,
      item?.concurrency ?? 3,
      item?.ignoreErrors ?? false,
      item?.logErrors !== false,
      item?.displaySuccess ?? false,
      item?.displayError ?? false,
    );
  }
}
