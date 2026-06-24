import { Injectable } from '@angular/core';

@Injectable({
  providedIn: 'root'
})
export class EncryptionTestService {

  constructor() { }

  private isBase64(str: string): boolean {
    const base64Pattern = /^(?:[A-Z0-9+/]{4})*(?:[A-Z0-9+/]{2}==|[A-Z0-9+/]{3}=)?$/i;
    return base64Pattern.test(str);
  }

  private isHexadecimal(str: string): boolean {
    const hexPattern = /^[0-9a-fA-F]+$/;
    return hexPattern.test(str) && (str.length % 2 === 0);
  }

  private hasHighEntropy(str: string): boolean {
    const uniqueChars = new Set(str).size;
    return uniqueChars > str.length * 0.6;
  }

  isEncrypted(str: string): boolean {

    if (typeof str !== 'string') {
      return false;
    }

    if (this.isBase64(str) || this.isHexadecimal(str)) {
      return true;
    }

    return this.hasHighEntropy(str);

  }

}
