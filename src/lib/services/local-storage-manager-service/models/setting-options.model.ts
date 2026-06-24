import { StorageType } from "./storage-type.enum"

export interface SettingOptionsInterface {
  storage?: StorageType
  expires?: number
  expiresIn?: string
  encrypted?: boolean
}

export class SettingOptions implements SettingOptionsInterface {

  constructor(
    public storage?: StorageType,
    public expires?: number,
    public expiresIn?: string,
    public encrypted?: boolean,
  ) {}

  static adapt(item?: any): SettingOptions {

    const storage = (typeof item?.storage !== 'undefined' && item?.storage !== null) ? Number(item.storage) : StorageType.GLOBAL;
    const expires = (typeof item?.expires !== 'undefined' && item?.expires !== null) ? Number(item.expires) : 0;
    const expiresIn = (typeof item?.expiresIn !== 'undefined' && item?.expiresIn !== null) ? item.expiresIn : '';
    const encrypted = (typeof item?.encrypted !== 'undefined' && item?.encrypted !== null) ? Boolean(item.encrypted) : false;

    return new SettingOptions(
      storage,
      expires,
      expiresIn,
      encrypted,
    )

  }

}
