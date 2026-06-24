export enum ChannelType {
  STATE = 'SYS',           // System/state channel (CRUD operations)
  PUBLIC = 'PUB',          // Public messaging (chat/broadcast)
  NOTIFICATION = 'MES',    // Notification channel (persistent messages)
  CUSTOM = ''              // No prefix (raw channel name)
}
