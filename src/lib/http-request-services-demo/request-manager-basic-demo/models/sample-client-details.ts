import { App } from "./app.model"

export interface ClientDetailsInterface {
  prod: string,
  dev: string,
}

export class ClientDetails implements ClientDetailsInterface {

  constructor(
    public prod = '',
    public dev = '',
  ) {}

  static adapt(item?: any): ClientDetails {

    return new ClientDetails(
      item?.prod,
      item?.dev,
    )

  }

}
