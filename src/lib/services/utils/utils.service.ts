
import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';

@Injectable({
  providedIn: 'root'
})
export class UtilsService {

  http = inject(HttpClient)

  constructor() { }

  isString(x: string | number) {
    return Object.prototype.toString.call(x) === '[object String]'
  }

  isObject(obj: any) {
    return Object.prototype.toString.call(obj) === '[object Object]'
  }

  JSONToString(value: any) {
    return (this.isObject(value)) ? JSON.stringify(value) : value
  }

  stringToJSON(value: string) {
    return (this.isJSON(value)) ? JSON.parse(value) : value
  }

  isJSON(str: any) {
    try {
      JSON.parse(str)
    } catch (e) {
      return false
    }
    return true
  }

  getValueByProp(obj: any, prop: string) {
    if(typeof obj === 'undefined') return false
    return obj[prop]
  }

  objectsEqual(x: any, y: any): boolean {

    const ok = Object.keys, tx = typeof x, ty = typeof y

    return x && y && tx === 'object' && tx === ty ? (
      ok(x).length === ok(y).length &&
        ok(x).every((key: any) => this.objectsEqual(x[key], y[key]))
    ) : (x === y)

  }

  getJSON(file: string) {
    return this.http.get(`assets/data/${file}`)
  }

  get today() {
    return new Date().getMilliseconds() / 1000
  }

  base32ToHex(base32: string): string {

    const base32chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567"

    const charToValue = (char: string) => base32chars.indexOf(char.toUpperCase())

    let bits = ''
    let hex = ''

    for (let i = 0; i < base32.length; i++) {
      const val = charToValue(base32.charAt(i))
      bits += val.toString(2).padStart(5, '0')
    }

    for (let i = 0; i + 4 <= bits.length; i += 4) {
      const chunk = bits.substr(i, 4)
      hex += parseInt(chunk, 2).toString(16)
    }

    return hex.toUpperCase()
  }

  binaryToHex(binary: string): string {
    let hex = '';
    for (let i = 0; i < binary.length; i += 8) {
      const byte = binary.substr(i, 8);
      const decimal = parseInt(byte, 2);
      hex += decimal.toString(16).padStart(2, '0');
    }
    return hex.padStart(32, '0').substr(0, 32);
  }

  // y = years, m = months, w = weeks, d = days, hr = hours, mn = minutes else seconds
  // returns epoch time corresponding to the expiry type
  expires(str?: string) {

    if(!str) return undefined

    const match = str.match(/[^0-9]+$/)

    const type = (match) ? str.slice(-match[0].length) : 0

    const now = Math.floor(new Date().getTime() / 1000)

    let value = 0;

    switch (type) {
      case
      'y':
        const years = parseInt(str.slice(0, -1))
        const dateY = new Date()
        dateY.setFullYear(dateY.getFullYear() + years, 0, 1)
        dateY.setHours(0, 0, 0, 0)
        value = Math.floor(dateY.getTime() / 1000)
        break;
      case
      'm':
        const months = parseInt(str.slice(0, -1))
        const dateM = new Date()
        dateM.setMonth(dateM.getMonth() + months, 1)
        dateM.setHours(0, 0, 0, 0)
        value = Math.floor(dateM.getTime() / 1000)
        break;
      case
      'w':
        const weeks = parseInt(str.slice(0, -1))
        const dateW = new Date()
        const daysUntilSunday = (7 - dateW.getDay()) % 7
        dateW.setDate(dateW.getDate() + daysUntilSunday + 1 + (weeks - 1) * 7)
        dateW.setHours(0, 0, 0, 0)
        value = Math.floor(dateW.getTime() / 1000)
        break;
      case
      'd':
        const days = parseInt(str.slice(0, -1))
        const dateD = new Date()
        dateD.setDate(dateD.getDate() + days)
        dateD.setHours(0, 0, 0, 0)
        value = Math.floor(dateD.getTime() / 1000)
        break;
      case
      'hr':
        const hrs = parseInt(str.slice(0, -2))
        value = now + (hrs * 3600)
        break;
      case
      'mn':
        const min = parseInt(str.slice(0, -2))
        value = now + (min * 60)
        break;
      default: //seconds
        const sec = parseInt(str.slice(0, -1))
        value = now + sec
        break;
    }
    return value;
  }

  hasExpired(expiryDate: number): boolean {
    if (!expiryDate || expiryDate === 0) return false
    const currentTime = Math.floor(new Date().getTime() / 1000)
    return expiryDate < currentTime
  }

  hasExpiry(setting: any) {
    return (setting?.expires) ? true : false
  }

  expiresIn(expiryDate: number) {

    if (!expiryDate) return;

    const now = Math.floor(new Date().getTime() / 1000);
    let diff = expiryDate - now;

    if (diff <= 0) return "Expired";

    const units = [
        { label: 'y', s: 31536000 },
        { label: 'm', s: 2592000 },
        { label: 'w', s: 604800 },
        { label: 'd', s: 86400 },
        { label: 'h', s: 3600 },
        { label: 'min', s: 60 },
        { label: 's', s: 1 },
    ];

    let result = [];

    for (const unit of units) {
        if (diff >= unit.s) {
            const value = Math.floor(diff / unit.s);
            diff %= unit.s;
            result.push(`${value}${unit.label}`);
        }
    }

    return result.join(', ');
  }

  lc = (str: string) => str.toLowerCase().replace(/[^\w\s]/g, '').replace(/\s+/g, '_')

}
