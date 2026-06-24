import { WSUser } from "./ws-user.model";

export interface ChannelMessageInterface {
    messageId?: number,        // NEW: Sequential ID per channel
    channel?: string,          // NEW: Channel name
    isReplay?: boolean,        // NEW: Replay indicator
    sessionId: any,
    content: any,
    timestamp?: string,
}

export class ChannelMessage implements ChannelMessageInterface {

  constructor(
    public messageId?: number,
    public channel?: string,
    public isReplay?: boolean,
    public sessionId: any = null,
    public content: any = null,
    public timestamp?: string,
  ) {}

  static adapt(item?: any): ChannelMessage {

    return new ChannelMessage(
      item?.messageId,
      item?.channel,
      item?.isReplay,
      item?.sessionId || item?.id,  // Support both for backward compatibility
      item?.content,
      item?.timestamp,
    )

  }

}
