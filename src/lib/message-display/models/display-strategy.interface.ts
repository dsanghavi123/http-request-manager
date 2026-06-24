import { CommunicationMessage } from '../models/communication-message.model';
import { DisplayConfig } from '../models/display-config.model';

export interface IDisplayStrategy {
  name: string;
  canHandle(message: CommunicationMessage): boolean;
  display(message: CommunicationMessage, config: DisplayConfig): void;
}
