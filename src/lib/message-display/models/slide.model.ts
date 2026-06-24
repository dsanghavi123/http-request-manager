export interface SlideInterface {
  title: string;
  message: string;
  image?: string;
  icon?: string;
}

export class Slide implements SlideInterface {
  constructor(
    public title: string = '',
    public message: string = '',
    public image?: string,
    public icon?: string
  ) {}

  static adapt(item?: any): Slide {
    return new Slide(
      item?.title,
      item?.message,
      item?.image,
      item?.icon
    );
  }
}
