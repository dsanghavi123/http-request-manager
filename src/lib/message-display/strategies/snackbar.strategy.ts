import { Injectable, inject } from '@angular/core';
import { ToastMessageService, ToastColors } from '@HDCA-ANALYTICS/toast-message';
import { IDisplayStrategy } from '../models/display-strategy.interface';
import { CommunicationMessage } from '../models/communication-message.model';
import { DisplayConfig } from '../models/display-config.model';

@Injectable()
export class SnackbarStrategy implements IDisplayStrategy {
  name = 'snackbar';

  private toastService = inject(ToastMessageService);

  canHandle(message: CommunicationMessage): boolean {
    return true;  // Always can handle (fallback strategy)
  }

  display(message: CommunicationMessage, config: DisplayConfig): void {
    const messageText = this.extractMessage(message.content);

    this.toastService.toastMessage(
      {
        message: messageText,
        color: ToastColors.INFO,
        icon: 'info',
        action: 'DONE'
      },
      config.autoDismiss ?? 3000
    );
  }

  private extractMessage(content: any): string {
    if (!content) return '';

    // Try nested content structure (backward compatibility)
    if (content.content?.message) {
      return content.content.message;
    }

    // Try direct message
    if (content.message) {
      return content.message;
    }

    return '';
  }
}
