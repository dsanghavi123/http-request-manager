import { Injectable, inject } from '@angular/core';
import * as CryptoJS from 'crypto-js';

import { RandomSignature } from './random';
import { AppService } from '../app.service';

@Injectable({
  providedIn: 'root'
})
export class SymmetricalEncryptionService {

  appID: string; // APP SERVICE TO MANAGER ENCRYPTION KEY

  private appService = inject(AppService)

  constructor() {
    // TODO: The APP ID is not a string, it is a function
    this.appID = (this.appService.appID) ? this.appService.appID : ''
    if(this.appID === '') console.warn('No App Key has been define')
  }

  generateCipherKey() {
    return (RandomSignature().toString() + RandomSignature().toString()).substring(0, 8)
  }

  encrypt(str: any, key = this.appID) {

    if(!str || key === '') return ''

    let _key = CryptoJS.enc.Utf8.parse(key)
    let _iv = CryptoJS.enc.Utf8.parse(key)

    try {

    const encrypted = CryptoJS.AES.encrypt(
      JSON.stringify(str), _key, {
        keySize: 16,
        iv: _iv,
        mode: CryptoJS.mode.ECB,
        padding: CryptoJS.pad.Pkcs7
      });

      return encrypted.toString()

    } catch(error: any) {
      console.log(error)
    }

    return
  }

  decrypt(str: string, key = this.appID) {

    if(!str || key === '') return null

    let _key = CryptoJS.enc.Utf8.parse(key)
    let _iv = CryptoJS.enc.Utf8.parse(key)

    try {

    const decrypted = CryptoJS.AES.decrypt(
      str, _key, {
        keySize: 16,
        iv: _iv,
        mode: CryptoJS.mode.ECB,
        padding: CryptoJS.pad.Pkcs7
      });

      // Check if the decrypted data is valid before converting to UTF-8
      const decryptedStr = decrypted.toString(CryptoJS.enc.Utf8);
      if (!decryptedStr) {
        console.warn('Decryption resulted in empty string');
        return null;
      }

      return decryptedStr;

    } catch(error: any) {
      const message = String(error?.message || '');
      if (message && !message.includes('Malformed UTF-8 data')) {
        console.warn('Decryption failed');
      }
      return null;
    }

    return null;
  }

  createSignature(url: string, len = 16) {
    const sig = CryptoJS.SHA256(url).toString(CryptoJS.enc.Hex)
    return sig.substring(0, len).toUpperCase()
  }

  normalizeURL(url: string) {
    const normalizedURL = url.replace(/(https?:\/\/)?(www\.)?/, '').replace(/\/+$/, '');
    return normalizedURL;
  }

  generateSignature(url: string) {
    const normalizedURL = this.normalizeURL(url)
    const hash = CryptoJS.SHA256(normalizedURL)
    const signature = hash.toString(CryptoJS.enc.Hex)
    return signature;
  }

}
