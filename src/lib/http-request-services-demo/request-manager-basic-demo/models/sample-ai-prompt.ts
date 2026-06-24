export interface AIPromptInterface {
  response: string
}

export class AIPrompt implements AIPromptInterface {

  constructor(
    public response = '',
  ) {}

  static adapt(item?: any): AIPrompt {

    return new AIPrompt(
      item?.response,
    )

  }

}
