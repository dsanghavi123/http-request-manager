import { Slide } from './slide.model';
import { Action } from './action.model';
import { DisplayConfig } from './display-config.model';

export interface MessageContentInterface {
  displayConfig?: DisplayConfig;
  title?: string;
  message: string;
  slides?: Slide[];
  image?: string;
  images?: string[];
  actions?: Action[];
  messageType?: string;
  icon?: string;
  data?: any;
}

export class MessageContent implements MessageContentInterface {
  constructor(
    public displayConfig?: DisplayConfig,
    public title?: string,
    public message: string = '',
    public slides?: Slide[],
    public image?: string,
    public images?: string[],
    public actions?: Action[],
    public messageType?: string,
    public icon?: string,
    public data?: any
  ) {}

  static adapt(item?: any): MessageContent {
    return new MessageContent(
      item?.displayConfig ? DisplayConfig.adapt(item.displayConfig) : undefined,
      item?.title,
      item?.message,
      item?.slides ? item.slides.map((slideItem: any) => Slide.adapt(slideItem)) : [],
      item?.image,
      item?.images,
      item?.actions ? item.actions.map((actionItem: any) => Action.adapt(actionItem)) : [],
      item?.messageType,
      item?.icon,
      item?.data
    );
  }
}

export interface CommunicationMessageInterface {
  type: string;
  messageId?: number;
  channel?: string;
  sessionId?: { id: string };
  timestamp?: string;
  content: MessageContent;
}

export class CommunicationMessage implements CommunicationMessageInterface {
  constructor(
    public type: string = '',
    public messageId?: number,
    public channel?: string,
    public sessionId?: { id: string },
    public timestamp?: string,
    public content: MessageContent = MessageContent.adapt()
  ) {}

  static adapt(item?: any): CommunicationMessage {
    return new CommunicationMessage(
      item?.type,
      item?.messageId,
      item?.channel,
      item?.sessionId,
      item?.timestamp,
      item?.content ? MessageContent.adapt(item.content) : MessageContent.adapt()
    );
  }
}
