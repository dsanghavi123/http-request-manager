import { UserMessage } from "./user-message.model"

export interface ChannelMessageInterface {
    channel: string,
    users: UserMessage[],
}

export class ChannelMessage implements ChannelMessageInterface {

  constructor(
    public channel: string,
    public users: UserMessage[] = [],
  ) {}

  static adapt(item?: any): ChannelMessage {

    return new ChannelMessage(
      item?.channel,
      (item?.users) ? item?.users.map((userItem: any) => UserMessage.adapt(userItem)) : [],
    )

  }

}
