import { StreamType } from './stream-type.enum';

export interface StreamConfigInterface {
  streamType: StreamType;
  totalHeader?: string;
}

export class StreamConfigModel implements StreamConfigInterface {
  constructor(
    public streamType: StreamType = StreamType.AI_STREAMING,
    public totalHeader: string = 'X-Total-Count'
  ) {}

  static adapt(item?: any): StreamConfigModel {
    return new StreamConfigModel(
      item?.streamType,
      item?.totalHeader
    );
  }
}
