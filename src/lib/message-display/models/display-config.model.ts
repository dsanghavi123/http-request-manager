export type DisplayType = 'snackbar' | 'dialog' | 'carousel' | 'banner' | 'inline';

export interface DisplayConfigInterface {
  type: DisplayType;
  supportsMarkdown?: boolean;
  stackable?: boolean;
  queueBehavior?: 'replace' | 'queue' | 'ignore';
  autoDismiss?: number;
  width?: string;
  height?: string;
}

export class DisplayConfig implements DisplayConfigInterface {
  constructor(
    public type: DisplayType = 'snackbar',
    public supportsMarkdown?: boolean,
    public stackable?: boolean,
    public queueBehavior?: 'replace' | 'queue' | 'ignore',
    public autoDismiss?: number,
    public width?: string,
    public height?: string
  ) {}

  static adapt(item?: any): DisplayConfig {
    return new DisplayConfig(
      item?.type,
      item?.supportsMarkdown,
      item?.stackable,
      item?.queueBehavior,
      item?.autoDismiss,
      item?.width,
      item?.height
    );
  }
}
