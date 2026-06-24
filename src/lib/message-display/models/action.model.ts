export interface ActionInterface {
  label: string;
  action: 'close' | 'navigate' | 'callback' | 'custom';
  target?: string;
  callback?: string;
  primary?: boolean;
}

export class Action implements ActionInterface {
  constructor(
    public label: string = '',
    public action: 'close' | 'navigate' | 'callback' | 'custom' = 'close',
    public target?: string,
    public callback?: string,
    public primary?: boolean
  ) {}

  static adapt(item?: any): Action {
    return new Action(
      item?.label,
      item?.action,
      item?.target,
      item?.callback,
      item?.primary
    );
  }
}
