export interface StateMessageInterface {
  sessionId: { id: string; ldap?: string; name?: string; email?: string };
  content: any;
}

export class StateMessage implements StateMessageInterface {
  constructor(
    public sessionId: { id: string; ldap?: string; name?: string; email?: string } = { id: '' },
    public content: any = {}
  ) {}

  static adapt(item?: any): StateMessage {
    return new StateMessage(
      item?.sessionId,
      item?.content
    );
  }
}
