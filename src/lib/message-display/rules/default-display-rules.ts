import { DisplayRule } from '../models/display-rule.interface';

export const defaultDisplayRules: DisplayRule[] = [
  {
    id: 'carousel',
    name: 'Carousel',
    match: (message) => message.content?.displayConfig?.type === 'carousel',
    display: {
      type: 'carousel',
      supportsMarkdown: true,
      stackable: false
    }
  },
  {
    id: 'dialog',
    name: 'Dialog',
    match: (message) => message.content?.displayConfig?.type === 'dialog',
    display: {
      type: 'dialog',
      supportsMarkdown: true,
      stackable: true
    }
  },
  {
    id: 'default',
    name: 'Snackbar',
    match: () => true,
    display: {
      type: 'snackbar',
      supportsMarkdown: false,
      stackable: true,
      autoDismiss: 3000
    }
  }
];
