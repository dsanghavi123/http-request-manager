# Encryption Utilities

The HTTP Request Manager library provides comprehensive encryption utilities for securing sensitive data, including both symmetric (AES) and asymmetric (RSA) encryption.

## Overview

**Features:**
- 🔐 **AES Symmetric Encryption** - Fast encryption for data at rest
- 🔑 **RSA Asymmetric Encryption** - Secure key exchange and digital signatures
- 🎲 **Random Generation** - Cryptographically secure random values
- 📝 **Key Pair Generation** - Generate RSA key pairs
- 🔒 **Secure Storage** - Integration with LocalStorage for encrypted persistence

## Installation

Encryption utilities are automatically available when you import `HttpRequestManagerModule`.

```typescript
import { HttpRequestManagerModule } from 'http-request-manager';

@NgModule({
  imports: [HttpRequestManagerModule.forRoot({
    LocalStorageOptions: {
      storageName: 'my-app-data',
      options: {
        encrypted: true  // Enable encryption
      }
    }
  })]
})
export class AppModule { }
```

### Provide APP_ID

For encryption to work, you must provide a unique APP_ID:

```typescript
import { APP_ID } from '@angular/core';

@NgModule({
  providers: [
    { provide: APP_ID, useValue: "my-unique-app-guid-12345" }
  ]
})
export class AppModule { }
```

## AES Symmetric Encryption

### SymmetricalEncryptionService

Fast encryption for data storage using AES algorithm.

**Usage:**

```typescript
import { Component, inject } from '@angular/core';
import { SymmetricalEncryptionService } from 'http-request-manager';

@Component({
  selector: 'app-secure-data',
  template: `
    <button (click)="encryptData()">Encrypt Data</button>
    <button (click)="decryptData()">Decrypt Data</button>
    <div>Encrypted: {{ encryptedData }}</div>
    <div>Decrypted: {{ decryptedData }}</div>
  `
})
export class SecureDataComponent {
  private encryption = inject(SymmetricalEncryptionService);
  
  encryptedData: string = '';
  decryptedData: string = '';
  originalData: any = { secret: 'sensitive-info', userId: 123 };

  encryptData() {
    this.encryptedData = this.encryption.encrypt(
      JSON.stringify(this.originalData)
    );
    console.log('Encrypted:', this.encryptedData);
  }

  decryptData() {
    const decrypted = this.encryption.decrypt(this.encryptedData);
    this.decryptedData = JSON.parse(decrypted);
    console.log('Decrypted:', this.decryptedData);
  }
}
```

**Methods:**

| Method | Parameters | Returns | Description |
|--------|-----------|---------|-------------|
| `encrypt(str, key?)` | `str: any` — data to encrypt, `key: string` — encryption key (defaults to `APP_ID`) | `string \| undefined` | Encrypts data using AES-ECB with PKCS7 padding |
| `decrypt(str, key?)` | `str: string` — encrypted data, `key: string` — decryption key (defaults to `APP_ID`) | `string \| null` | Decrypts AES-encrypted data; returns `null` on failure |
| `generateCipherKey()` | none | `string` | Generates a random 8-character cipher key |
| `createSignature(url, len?)` | `url: string`, `len: number` — length (default: 16) | `string` | Creates a SHA-256 signature from a URL |
| `normalizeURL(url)` | `url: string` | `string` | Strips protocol and www prefix, removes trailing slashes |
| `generateSignature(url)` | `url: string` | `string` | Generates a SHA-256 hash of the normalized URL |

> **Note:** `encrypt()` and `decrypt()` use AES in ECB mode with PKCS7 padding. The `key` parameter defaults to the `APP_ID` injection token. If no `APP_ID` is provided, encryption/decryption returns empty/null.

## RSA Asymmetric Encryption

### AsymmetricalEncryptionService

Secure encryption using public/private key pairs for enhanced security.

**Usage:**

```typescript
import { Component, inject } from '@angular/core';
import { AsymmetricalEncryptionService } from 'http-request-manager';

@Component({
  selector: 'app-rsa-encryption',
  template: `
    <button (click)="generateKeys()">Generate Key Pair</button>
    <button (click)="encryptWithPublicKey()">Encrypt</button>
    <button (click)="decryptWithPrivateKey()">Decrypt</button>
    
    <div *ngIf="publicKey">
      <h3>Public Key</h3>
      <pre>{{ publicKey }}</pre>
    </div>
    
    <div *ngIf="privateKey">
      <h3>Private Key</h3>
      <pre>{{ privateKey }}</pre>
    </div>
  `
})
export class RsaEncryptionComponent {
  private encryption = inject(AsymmetricalEncryptionService);
  
  publicKey: string = '';
  privateKey: string = '';
  encryptedData: string = '';
  decryptedData: string = '';

  generateKeys() {
    const keyPair = this.encryption.generateKeyPair();
    this.publicKey = keyPair.publicKey;
    this.privateKey = keyPair.privateKey;
  }

  encryptData() {
    const data = 'Sensitive information';
    this.encryption.encryptData(
      this.publicKey,
      data
    ).subscribe(encrypted => {
      this.encryptedData = encrypted;
    });
  }

  decryptData() {
    this.encryption.decryptData(
      this.privateKey,
      this.encryptedData
    ).subscribe(decrypted => {
      this.decryptedData = decrypted;
    });
  }
}
```

**Methods:**

```typescript
generateKeyPair(modulusLength?: number): Observable<CryptoKeyPair>
encryptData(publicKey: CryptoKey, data: string): Observable<string>
decryptData(privateKey: CryptoKey, encryptedData: string): Observable<string>
pemToArrayBuffer(pem: string): ArrayBuffer
base64ToArrayBuffer(base64: string): ArrayBuffer
arrayBufferToBase64(buffer: ArrayBuffer): string
base64ToPEM(base64Key: string, publicKey?: boolean): string
pemToCryptoKey(pem: string, algorithm: RsaHashedKeyGenParams, extractable: boolean, keyUsages: KeyUsage[], format?: string): Observable<CryptoKey>
```

**Note:** All encryption/decryption methods return `Observable` for async cryptographic operations.

## Key Pair Generation

### Generate RSA Keys on Mac

Use the built-in openssl command-line tool:

#### Step 1: Generate Private Key

```bash
openssl genpkey -algorithm RSA -out private_key.pem -pkeyopt rsa_keygen_bits:2048
```

#### Step 2: Extract Public Key

```bash
openssl rsa -pubout -in private_key.pem -out public_key.pem
```

#### Step 3: View Keys

```bash
# View private key
cat private_key.pem

# View public key
cat public_key.pem
```

### Example Key Pair

```
-----BEGIN PRIVATE KEY-----
MIIEvAIBADANBgkqhkiG9w0BAQEFAASCBKYwggSiAgEAAoIBAQC2mvvEWn/aMikX
A8+/Po2R4+PHwC9wxa10fr75sR9Wbuq8NY/yY174JHR4rRmyV8EnKEfyoTzfsvTO
858lPD4DuUKESh+NDKiLNUdY4isrR060rxzJn+30OzKkZIHWhIZY3jqEw7C+glMV
Fmphtci4WQqPYwi1rX3YswE0MJhF/a+HCZ5erDmET/PFZJtTSsx47zbeck2Mnfta
KpF/wS9jYtpUFrf/vSuTo4Q0libauiFwPgCeYTGEBGGbKVnbAbM71qqmjOxT0ItW
TbsrGWG54G6vTxg/mnzxpJfMNlVOogv9u2YcG0lEQ/xo9P88WBWPdE0TK5V37GOq
3twvUruHAgMBAAECggEAThZZqr6OpQbFRofFO8GqtaQQAJghUWbfRY176ngBcCtP
azu2ek9fSdsBCafwcLERMscJeWrVBs5W3PcWa8xmsp3zIXI3KtCqdJlMkOhq0H+W
WzL1Kw2eqs3z2pP2Z/9VGkSyHps2hklh8QccZ/teQeMl3mpZy6NMyTHHRoOvYmIg
TBhDPL+WWJXPVlgKle3RRDVeD1JVo5XmsOW4I8FRyp5f7BZE1IwPTNDUATAtwC8u
dHHo1rTkWIk2gxVPRcH61w8ceij4VPv7Sk7iFobcLkscTwbTzondU3YssSYEmayW
5+qhIbHXWnn4FVMPVrDUORVAW8naCrVVBCYGWFDnQQKBgQDcsQ07EaYWDnRQ0xcq
5hTQUnd137CKNQcLXJ8T+ghuj5v0ZhPpu3YZDjm+rX52mrFN4+kEMKkCjFJAeKaI
omqKb/i57t7tcQKsbGdtUyRt7PirnHed7dlEo0ElwBWr58hTcUuTnoIiQM3sgmpn
VrlntlWpVWr0hoJMxRS6Pb6xQQKBgQDT0gVdNm0+ZrBKDWWKkeaQHHyxdva8Dt6C
NEjP+uU16hF6CsPGCvDuNA9PMIqGHR914aeEwYWtma6/zI1T74jhlUiyAHkpW373
+xNWmruq8k3UlVBK8JIjH/LOXNV5Gw85yLJwokhl6A8m4DSMkDJZTLVXfYQ24su1
TMDz0yhyxwKBgA/jNx6fgKNp2vnOmIZgFfOBXFRCDEWG18D7pAAeKek7sXCAwMI8
2p2nJoURnF8Rd94xoB7LGf+y9mDpzqNbfewFb5SDG81gK18aVr/KEn9PZf+Evh/C
dbe5QQFkuKqtfwBy0YwJBzlMDQcPxHU4CxTqTXRpT8/Wtx6ruXhG5amBAoGANXmC
8ypHYAaKoNdK+DWnMGCQtjijR4y1bceHTkI31WmXKelHzVp7wpcP+lz1y6/Ufm0O
XnyAo/f1XuRkFXmWY+TNKmrmK6O2pSIUmruLfzeWoIFleNXM/uMU6DYVinJjYKIj
Mj416swv7w+RFJ9epp6v9Ttxwm11IfsThzqarocCgYAPbtk6kqJwxq5I49NoC3Nm
WozUs31UywHJLS4JeudityA7ZTD8kULyhCig+Mrupiu3qLAmFtJzYFFIoP4msIOC
xMQ2qHvUyX9BwpONDwZ6fjwQYa8/kt22MelVICKqDpyYlOipV/YRKMNXsaQJd6xB
pkaCFGUW4xoRwTR/So/RnQ==
-----END PRIVATE KEY-----
```

## Random Generation

### Random Utilities

Generate cryptographically secure random values using the exported utility functions.

```typescript
import { Random, RandomNumber, RandomNumbers, RandomNumbersUnique, RandomStr, RandomSignature, UUID, UUID_STR } from 'http-request-manager';

// Generate a random float between 0 and 1
const randomFloat = Random();  // e.g., 0.7382

// Generate a random integer between min and max
const randomInt = RandomNumber(1, 100);  // e.g., 42

// Generate an array of random integers
const randomInts = RandomNumbers(1, 100, 5);  // e.g., [23, 87, 5, 64, 41]

// Generate an array of unique random integers
const uniqueInts = RandomNumbersUnique(1, 50, 10);  // 10 unique numbers between 1-50

// Generate a random string
const randomStr = RandomStr();  // e.g., '3k8d2j'

// Generate a random 32-bit unsigned integer (for signatures)
const randomSig = RandomSignature();  // e.g., 2847593

// Generate a UUID (crypto-based)
const uuid = UUID();  // e.g., '550e8400-e29b-41d4-a716-446655440000'

// Generate a UUID string (fallback)
const uuidStr = UUID_STR();  // e.g., 'a1b2c3d4-e5f6-7890-abcd-ef1234567890'
```

**Exported Functions:**

| Function | Signature | Returns | Description |
|----------|-----------|---------|-------------|
| `Random` | `(): number` | `number` | Cryptographically secure random float (0–1) |
| `RandomNumber` | `(min: number, max: number): number` | `number` | Random integer between `min` and `max` |
| `RandomNumbers` | `(min: number, max: number, length: number): number[]` | `number[]` | Array of random integers |
| `RandomNumbersUnique` | `(min: number, max: number, length: number): number[]` | `number[]` | Array of unique random integers |
| `RandomStr` | `(): string` | `string` | Random string from `Uint32Array` |
| `RandomSignature` | `(): number` | `number` | Random 32-bit unsigned integer |
| `UUID` | `(): string` | `string` | Crypto-based UUID (`crypto.randomUUID()`) |
| `UUID_STR` | `(): string` | `string` | Fallback UUID string generation |

## Integration with LocalStorage

When encryption is enabled in LocalStorageManagerService:

```typescript
import { LocalStorageManagerService } from 'http-request-manager';

@Injectable({ providedIn: 'root' })
export class SecureStorageService {
  private storage = inject(LocalStorageManagerService);

  constructor() {
    this.storage.init({
      store: 'secure-data',
      options: {
        encrypted: true,  // All data is encrypted with AES
        storage: StorageType.GLOBAL
      }
    });
  }

  saveSecretData(data: any) {
    this.storage.setItem('sensitive', data);
    // Data is automatically encrypted before storage
  }

  getSecretData() {
    return this.storage.getItem('sensitive');
    // Data is automatically decrypted on retrieval
  }
}
```

## Security Best Practices

### 1. Protect Private Keys

```typescript
// ❌ NEVER store private keys in code
const privateKey = '-----BEGIN PRIVATE KEY-----...';

// ✅ Store in secure environment variables or secure vault
const privateKey = process.env.PRIVATE_KEY;
```

### 2. Use APP_ID Uniquely

```typescript
// ❌ Don't use generic APP_ID
{ provide: APP_ID, useValue: 'my-app' }

// ✅ Use unique GUID
{ provide: APP_ID, useValue: '550e8400-e29b-41d4-a716-446655440000' }
```

### 3. Encrypt Sensitive Data

```typescript
// ❌ Don't store sensitive data in plain text
localStorage.setItem('token', 'secret-jwt-token');

// ✅ Use encrypted storage
storage.setItem('token', 'secret-jwt-token'); // Auto-encrypted
```

### 4. Rotate Keys Periodically

```typescript
// Generate new key pairs periodically
const newKeyPair = encryption.generateKeyPair();
// Update stored public key
// Securely distribute new public key
```

## Use Cases

### 1. Secure User Preferences

```typescript
interface SecurePreferences {
  apiKeys: string[];
  passwords: { [service: string]: string };
  tokens: string[];
}

// Store with encryption
storage.setItem('preferences', preferences);
```

### 2. Protect API Keys

```typescript
const apiKey = 'sk-1234567890';
const encrypted = encryption.encrypt(apiKey);
localStorage.setItem('encryptedApiKey', encrypted);
```

### 3. Secure Communication

```typescript
// Encrypt message with recipient's public key
const encryptedMessage$ = encryption.encryptData(
  recipientPublicKey,
  message
);

// Recipient decrypts with private key
const decrypted$ = encryption.decryptData(
  recipientPrivateKey,
  encryptedMessage
);
```

## EncryptionTestService

A utility service for detecting whether a string value appears to be encrypted.

```typescript
import { EncryptionTestService } from 'http-request-manager';

@Component({ /* ... */ })
export class MyComponent {
  private encryptionTest = inject(EncryptionTestService);

  checkData(data: string) {
    if (this.encryptionTest.isEncrypted(data)) {
      console.log('Data appears to be encrypted');
    }
  }
}
```

**Methods:**

| Method | Parameters | Returns | Description |
|--------|-----------|---------|-------------|
| `isEncrypted(str)` | `str: string` | `boolean` | Returns `true` if the string appears to be Base64, hexadecimal, or has high entropy (likely encrypted) |

> **Note:** `EncryptionTestService` uses heuristic checks (Base64 pattern, hex pattern, entropy analysis) and may produce false positives. It is intended for quick checks, not cryptographic verification.

## Related Documentation

- [`LocalStorage Manager`](LOCAL_STORAGE_README.md) - Encrypted storage integration
- [`Utils Service`](UTILS_README.md) - All utility functions
- [`Models Guide`](MODELS_README.md) - Configuration models
- [`Complete API Reference`](COMPLETE_API_REFERENCE.md) - Full API documentation

## Security Considerations

⚠️ **Important:**

1. **Key Management** - Private keys must be kept secure
2. **APP_ID** - Must be unique per application
3. **Encryption Overhead** - Encryption adds processing time
4. **Browser Security** - Client-side encryption is not a substitute for server-side security
5. **Key Rotation** - Implement key rotation for long-term security

For production use, consider:
- Server-side key management
- Hardware Security Modules (HSM)
- Key derivation functions (PBKDF2, bcrypt)
- Regular security audits
