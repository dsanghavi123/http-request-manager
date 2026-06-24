export interface DownloadLabelsInterface {
  error: string;
  action: string;
  icon: string;
}

export class DownloadLabels implements DownloadLabelsInterface {
  constructor(
    public error = '',
    public action = '',
    public icon = 'error',
  ) {}

 static adapt(item?: any): DownloadLabelsInterface {
    return new DownloadLabels(
      item?.error,
      item?.action,
      item?.icon,
    )

  }
}
