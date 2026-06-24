import { Injectable } from '@angular/core';

import { BehaviorSubject, EMPTY, Observable, from, of } from 'rxjs';
import { map, catchError } from 'rxjs/operators';

@Injectable({
  providedIn: 'root'
})
export class AsymmetricalEncryptionService {

  constructor() {}

  generateKeyPair(modulusLength = 2048): Observable<CryptoKeyPair> {
  
    // modulusLength - 1024, 2048, 4096
    // hash - SHA-256

   return from(crypto.subtle.generateKey(
      {
        name: "RSA-OAEP",
        modulusLength,
        publicExponent: new Uint8Array([1, 0, 1]), // 65537
        hash: { name: "SHA-256" }
      },
      true, // Extractable keys
      ["encrypt", "decrypt"]
    ))

  }

  encryptData(publicKey: CryptoKey, data: string) {

    const encodedData = new TextEncoder().encode(data)

    return from(crypto.subtle.encrypt(
      {
        name: "RSA-OAEP"
      },
      publicKey,
      encodedData
    )).pipe(
      map(enc => this.arrayBufferToBase64(enc))
    )

  }

  decryptData(privateKey: CryptoKey, encryptedData: string) {

    const encStr = this.base64ToArrayBuffer(encryptedData)

    return from(crypto.subtle.decrypt(
      {
        name: "RSA-OAEP"
      },
      privateKey,
      encStr
    ).then(decryptedData => {
      return new TextDecoder().decode(decryptedData)
    }))

  }

  pemToArrayBuffer(pem: string): ArrayBuffer {

    const b64 = pem.replace(/(-----BEGIN (RSA )?(PRIVATE|PUBLIC) KEY-----|-----END (RSA )?(PRIVATE|PUBLIC) KEY-----|\n)/g, '')
    const binaryString = atob(b64)
    const len = binaryString.length
    const buffer = new ArrayBuffer(len)
    const view = new Uint8Array(buffer)

    for (let i = 0; i < len; i++) {
      view[i] = binaryString.charCodeAt(i)
    }

    return buffer

  }

  base64ToArrayBuffer(base64: string): ArrayBuffer {
    
    const binaryString = atob(base64);
    const len = binaryString.length;
    const buffer = new ArrayBuffer(len);
    const view = new Uint8Array(buffer);

    for (let i = 0; i < len; i++) {
        view[i] = binaryString.charCodeAt(i);
    }

    return buffer;
  }

  arrayBufferToBase64(buffer: ArrayBuffer): string {

    let binary = '';
    const bytes = new Uint8Array(buffer);
    const len = bytes.byteLength;

    for (let i = 0; i < len; i++) {
      binary += String.fromCharCode(bytes[i]);
    }

    return window.btoa(binary)

  }

  base64ToPEM(base64Key: string, publicKey = true) {

    const keyType = (publicKey) ? 'PUBLIC' : 'PRIVATE'

    const header = `-----BEGIN ${keyType} KEY-----\n`
    const footer = `\n-----END ${keyType} KEY-----`

    const keyBody = base64Key.match(/.{1,64}/g)?.join("\n") || ""

    return header + keyBody + footer

  }

  pemToCryptoKey(
    pem: string, 
    algorithm: RsaHashedKeyGenParams, 
    extractable: boolean, 
    keyUsages: KeyUsage[],
    format: any = "pkcs8" //"raw" | "pkcs8" | "spki"
    ) {
    
    const buffer = this.pemToArrayBuffer(pem);

    console.log('buffer found ', buffer);
    
    return from(crypto.subtle.importKey(
      format,
      buffer,
      algorithm,
      extractable,
      keyUsages
    ))

  }
  
  // TESTING

  testGenerateKeys(): Observable<string> {
    const testSequence: BehaviorSubject<string> = new BehaviorSubject<string>("");
    const testSequence$: Observable<string> = testSequence.asObservable();
    testSequence.next("Test Generating Keys");

    // GENERATE KEYS
    this.generateKeyPair().subscribe((data) => {

      console.log("GEN-GENERATED KEYS: ", data)

      crypto.subtle.exportKey('spki', data.publicKey)
      .then(key => {
        const publicKeyBase64 = this.arrayBufferToBase64(key);
        console.log("GEN-EXPORT PUBLIC KEY: ", this.base64ToPEM(publicKeyBase64, true));
      })

      crypto.subtle.exportKey('pkcs8', data.privateKey)
      .then(key => {
        const privateKeyBase64 = this.arrayBufferToBase64(key);
        console.log("GEN-EXPORT PRIVATE KEY: ", this.base64ToPEM(privateKeyBase64, false));
      });

      // TEST WITH GENERATED KEYS
      this.encryptData(data.publicKey, "Sample Data here - Mike Bonifacio")
          .subscribe((enc) => {

            console.log("GEN-ENCRYPT==>: ", enc)

            this.decryptData(data.privateKey, enc).subscribe((dec) => {
              testSequence.next('Test Passed');
              testSequence.complete();
            })

          })

    })
    return testSequence$;

  }

  testDecryptionWithKeys(): Observable<string> {
    const testSequence: BehaviorSubject<string> = new BehaviorSubject<string>("");
    const testSequence$: Observable<string> = testSequence.asObservable();
    testSequence.next("Test Generating Keys");

    const privateKey = `-----BEGIN PRIVATE KEY-----
    MIIEvwIBADANBgkqhkiG9w0BAQEFAASCBKkwggSlAgEAAoIBAQDKVBkCWNb9eHVF
    twAA5mdAyvXFix3WavdrsoYRkvtCl8ogDBQf8f6N0bRkDF1zcVHRrNAEyozXDtuD
    kFgSiivBFREI7fiS3sOvduq6FaGXzX0IY6oaVMu8oOPgDvC0yvoohR+0Qxq2d6lP
    SPyHeKQaxP4KxzCJJzB1XAcbd2eFzUUDv25mNlwdVkmW8FI/sAxnJLgPTW78dzfX
    Ddfk+nxdIqxVKSLATnL0kMN7aGJx24UozioAIpzvvvF5/+7HTd1gi6NeCqrAYr3g
    iP364AE26CFwFvHnafO9uNQhlQ+uiNnOoInXByfFGVP+RidSpfLzaxDjs6RDwpol
    h098btONAgMBAAECggEAAVhHM2OD5IkUtuowwcKNaCTKGmrClRE3gMuzJeBsSJEy
    uAReUFILZylcnhegDytSti2vDA9T7xqtO6CU0p3V8LpU89JMOPRb/deirI4UXSpx
    xbNyjirOO6bnrNlOWfKexdQQsikYPzF2iM1Scpr1u9ZDCHZOl1ZYSrkve5My4coP
    3Gx6tTBqL0jQBfcpf4ES8BH3JSawR/MgqzDS74+bI2VH+kvuPAC1L4fBgaV3VUv0
    nFzim5A3s5VaXPgJbEIghP9BkYGFkeT9ma3nliEZWc96AzsmowFn1ayCvrNVPo9R
    ECD2NnttBiCJZt3H93sR9+OTeA8Bls+aZGlKd5mLAQKBgQDpf8nIYUm/Zmls7/lQ
    QBUSGHEYrbjNsEejQsPgNDtg2EVSxdUkvTn7Wb+HExTk09Z5bNvhaO2532/FH9y8
    ahSXafiMXpfR2olwXdOB9yXXl4F5C0LGnmzGim4OSeWzAX0JCL470KaS0QN3EmoG
    9F0YCfMnZXNTweSSx4xvlO6ggQKBgQDd01uIolm7z1DIWCwNERAXP2GDwcvxyzYK
    YqJfKDeHt2t6yIzZMMotnPDy+OlcdGspIIHkB5a+SZN5Nt7DUKg/MnyOZ3KbVq41
    k7dR4Ka3LRnGkesy7lSr7ef1rfquyR75OXJQcPWvkFcLu0TMiQhvptatZ8VN+F4n
    fDQELRotDQKBgQCgN+AUT7VT0QjcCBnRV/ddUEoiPenFsYSmYMSYzh5ESIHg1wB2
    0iS79Iw4Of6nOTg8X1bM57vfQ5Kk90T2P+/bKYqzfqC8DTErWiYsUpKzyTC9Bt4N
    /Vz0Kr5zrX8ggg/yp/4oevYhXav8AzWfigNq4EDpMnKc8TlPAf+5/L50gQKBgQC2
    mLPhPhr1gUszD3l7bA89w7uGlLFHoQoj9FtKTzWervp3QLzIT+QtNeIVb5XQuDg5
    y3uAdEq+6pvNjMBEMJG+K9Xh9v+dJPYUPjsJ2A4D/MkZ7qWX8B2cxSJK1uLim8W2
    S3ZxBvsGgJ9WldmlMCvUlJZkeWYtr4P5psC+q02/xQKBgQCDII/jcV2+lRM2iNTe
    vBijZSaNMEWOK/Y+/HFK8GYKXnB+xNWhrm8rKgWGzpDJAUPMh9Tt+leW9LKEBuzF
    Y1bGblmGm1zsPWpIx05Fdtv9eOJmFnXbGzIsYyhadZnPcQOWhqxtpVxSuul0Jc7Q
    XNq4qPaPXhbQAshgtyBt75DMkw==
    -----END PRIVATE KEY-----`
    
        const pubKey = `-----BEGIN PUBLIC KEY-----
    MIIBIjANBgkqhkiG9w0BAQEFAAOCAQ8AMIIBCgKCAQEAylQZAljW/Xh1RbcAAOZn
    QMr1xYsd1mr3a7KGEZL7QpfKIAwUH/H+jdG0ZAxdc3FR0azQBMqM1w7bg5BYEoor
    wRURCO34kt7Dr3bquhWhl819CGOqGlTLvKDj4A7wtMr6KIUftEMatnepT0j8h3ik
    GsT+CscwiScwdVwHG3dnhc1FA79uZjZcHVZJlvBSP7AMZyS4D01u/Hc31w3X5Pp8
    XSKsVSkiwE5y9JDDe2hicduFKM4qACKc777xef/ux03dYIujXgqqwGK94Ij9+uAB
    NughcBbx52nzvbjUIZUProjZzqCJ1wcnxRlT/kYnUqXy82sQ47OkQ8KaJYdPfG7T
    jQIDAQAB
    -----END PUBLIC KEY-----`

    const algorithm: RsaHashedKeyGenParams = {
      name: "RSA-OAEP",
      modulusLength: 2048,
      publicExponent: new Uint8Array([1, 0, 1]),
      hash: "SHA-256"
    };

    // ENCRYPT
    this.pemToCryptoKey(
      pubKey,
      algorithm,
      true,
      ["encrypt"],
      "spki"
    ).subscribe((keyPublic) => {

      // console.log("PUBLIC KEY: ", keyPublic)

      this.encryptData(keyPublic, "Sample Data here - Mike Bonifacio")
      .subscribe((str) => {
        console.log("ENCRYPTED STRING: ", str);
        testSequence.next('encrypted string success');
      })

    })

    const enc = "r7UOuEGBZ6jbVTOIBuv9jFOEtRiedmS27hfW40k7XKCTsQ5VhWup0qu2BA2ANZaGKii/uehJ/RSPiyfGbJ6leJrat0mA1hPqH/XodaBzLMDigvdYM1NSXFZMDa40OpLUIXbPlAvybjcGu7Bal+LMA8htHrFu/OmM/fHI66xOzzpuXSYx0OkWjtY81rUQ1FFkvrkx2jGFPZ0p+Nw/v3Q4cJnet6V63vCueFlD749VMcVXo7pvz4AIPpB+IOy3kbxaYTPakLVioJERU6GFMXWkECuRvohhS9CETcORZtRVRkvhcHk3lxgIhfqojUKYgD6K5dDELDPsWIS+iTG1XIQIlg==";

    // DECRYPTION
    this.pemToCryptoKey(
      privateKey,
      algorithm,
      false,
      ["decrypt"],
      "pkcs8"
    ).subscribe((key) => {

      // console.log("DECRYPT ===", key)

      this.decryptData(key, enc)
      .pipe(
        catchError(err => {
          console.log("ERROR: ", err);
          return EMPTY
        })
      ).subscribe((str) => {
        console.log("DECRYPTED STRING: ", str);
        testSequence.next('decrypted string success');
      })

    })

    return testSequence$;
  };
}
