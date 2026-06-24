export interface StreamProgressInterface {
  received: number;
  total?: number;
  percent: number;
  stage: 'connecting' | 'streaming' | 'complete' | 'error';
}

export class StreamProgressModel implements StreamProgressInterface {
  constructor(
    public received: number = 0,
    public total?: number,
    public percent: number = 0,
    public stage: 'connecting' | 'streaming' | 'complete' | 'error' = 'connecting'
  ) {}

  static adapt(item?: any): StreamProgressModel {
    return new StreamProgressModel(
      item?.received,
      item?.total,
      item?.percent,
      item?.stage
    );
  }
}
