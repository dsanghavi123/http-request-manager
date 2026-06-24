import { DisplayConfig } from './display-config.model';
import { CommunicationMessage } from './communication-message.model';

export interface DisplayRuleInterface {
  id: string;
  name?: string;
  match: (message: CommunicationMessage) => boolean;
  display: DisplayConfig;
}

export class DisplayRule implements DisplayRuleInterface {
  constructor(
    public id: string = '',
    public name?: string,
    public match: (message: CommunicationMessage) => boolean = () => false,
    public display: DisplayConfig = DisplayConfig.adapt(),
  ) {}

  static adapt(item?: any): DisplayRule {
    return new DisplayRule(
      item?.id,
      item?.name,
      item?.match,
      item?.display ? DisplayConfig.adapt(item.display) : DisplayConfig.adapt(),
    );
  }
}

