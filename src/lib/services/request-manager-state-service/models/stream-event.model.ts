import { StreamEventMetadataModel } from './stream-event-metadata.model';

export interface StreamEventInterface<T = any> {
  type: 'progress' | 'complete' | 'data';
  data: T;
  metadata?: StreamEventMetadataModel;
}

export class StreamEventModel<T = any> implements StreamEventInterface<T> {
  constructor(
    public type: 'progress' | 'complete' | 'data' = 'data',
    public data: T = null as any,
    public metadata?: StreamEventMetadataModel
  ) {}

  static adapt<T = any>(item?: any): StreamEventModel<T> {
    return new StreamEventModel<T>(
      item?.type,
      item?.data,
      item?.metadata ? StreamEventMetadataModel.adapt(item.metadata) : undefined
    );
  }
}
