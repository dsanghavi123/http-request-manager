export interface RetryOptionsInterface {
  times?: number // total request to be made including initial request
  delay?: number // seconds (<= 3 default 3 seconds)
}

export class RetryOptions implements RetryOptionsInterface {

  constructor(
    public times = 0,
    public delay = 3,
  ) {}

  static adapt(item?: any): RetryOptions {

    return new RetryOptions(
      item?.times,
      item?.delay
    )

  }

}
