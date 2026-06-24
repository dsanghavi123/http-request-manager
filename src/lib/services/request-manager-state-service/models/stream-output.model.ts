import { StreamProgressModel } from './stream-progress.model';

export interface StreamOutputInterface<T = any> {
  data: T[];
  progress: StreamProgressModel;
  endpoint?: string;
}

export class StreamOutputModel<T = any> implements StreamOutputInterface<T> {
  constructor(
    public data: T[] = [],
    public progress: StreamProgressModel = new StreamProgressModel(),
    public endpoint?: string
  ) {}

  static adapt<T = any>(item?: any): StreamOutputModel<T> {
    return new StreamOutputModel<T>(
      Array.isArray(item?.data) ? item.data : [],
      item?.progress ? StreamProgressModel.adapt(item.progress) : new StreamProgressModel(),
      item?.endpoint
    );
  }
}
