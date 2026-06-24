export interface NotificationMessageInterface {
  sessionId: { id: string; ldap?: string; name?: string; email?: string; color?: string };
  message: string;
  [key: string]: any;
}

export class NotificationMessage implements NotificationMessageInterface {
  sessionId: { id: string; ldap?: string; name?: string; email?: string; color?: string };
  message: string;
  [key: string]: any;

  constructor(
    sessionId: { id: string; ldap?: string; name?: string; email?: string; color?: string } = { id: '' },
    message: string = '',
    additionalProperties: any = {}
  ) {
    this.sessionId = sessionId;
    this.message = message;
    Object.assign(this, additionalProperties);
  }

  static adapt(item?: any): NotificationMessage {
    return new NotificationMessage(
      item?.sessionId,
      item?.message,
      item
    );
  }
}
