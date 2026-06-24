export interface PublicMessageInterface {
  sessionId: { id: string; ldap?: string; name?: string; email?: string };
  content: { message: string; [key: string]: any };
}

export class PublicMessage implements PublicMessageInterface {
  constructor(
    public sessionId: { id: string; ldap?: string; name?: string; email?: string } = { id: '' },
    public content: { message: string; [key: string]: any } = { message: '' }
  ) {}

  static adapt(item?: any): PublicMessage {
    return new PublicMessage(
      item?.sessionId,
      item?.content
    );
  }
}
