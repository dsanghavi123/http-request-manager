import { StreamType } from './stream-type.enum';

export interface StreamEventMetadataInterface {
  timestamp: Date;
  streamType: StreamType;
  contentLength?: number;
}

export class StreamEventMetadataModel implements StreamEventMetadataInterface {
  constructor(
    public timestamp: Date = new Date(),
    public streamType: StreamType = StreamType.AI_STREAMING,
    public contentLength?: number
  ) {}

  static adapt(item?: any): StreamEventMetadataModel {
    return new StreamEventMetadataModel(
      item?.timestamp,
      item?.streamType,
      item?.contentLength
    );
  }
}
