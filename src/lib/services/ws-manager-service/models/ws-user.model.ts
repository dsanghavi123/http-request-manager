export interface WSUserInterface {
    id: string,
    ldap?: string,
    name?: string,
    email?: string,
    [key: string]: any,  // Allow additional properties
}

export class WSUser implements WSUserInterface {

  constructor(
    public id: string = '',
    public ldap: string = '',
    public name: string = '',
    public email: string = '',
  ) {}

  static adapt(item?: any): WSUser {
    const user = new WSUser(
      item?.id || item?.sessionId,  // Support both for backward compatibility
      item?.ldap,
      item?.name,
      item?.email,
    );
    // Copy any additional properties
    if (item) {
      Object.keys(item).forEach(key => {
        if (!['id', 'sessionId', 'ldap', 'name', 'email'].includes(key)) {
          (user as any)[key] = item[key];
        }
      });
    }
    return user;
  }

}


