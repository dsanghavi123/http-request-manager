export interface ChannelInfoInterface {
  name: string
  canSubscribe: boolean
}

export class ChannelInfo implements ChannelInfoInterface {

  constructor(
    public name = '',
    public canSubscribe = false,
  ) {}

  static adapt(item?: any): ChannelInfo {
    // Handle string input (backward compatibility with old server responses)
    if (typeof item === 'string') {
      return new ChannelInfo(item, true);  // Assume subscribable
    }

    // Handle object input (new server responses)
    // Default canSubscribe to true if not specified (backward compat)
    return new ChannelInfo(
      item?.name,
      item?.canSubscribe ?? true,
    )
  }

}


