<!-- markdownlint-disable MD022 MD031 MD032 MD060 -->

# Utility Services Documentation

This document covers the utility services and base request services that power the `http-request-manager` library. These services handle HTTP headers, URL construction, object merging, query parameter tracking, color generation, and the foundational request classes.

## Table of Contents

1. [AppService](#appservice)
2. [HeadersService](#headersservice)
3. [PathQueryService](#pathqueryservice)
4. [ObjectMergerService](#objectmergerservice)
5. [QueryParamsTrackerService](#queryparamstrackerservice)
6. [RandomColorUtils](#randomcolorutils)
7. [RequestService](#requestservice)
8. [RequestSignalsService](#requestsignalsservice)

---

## AppService

⚠️ **Internal Service** — Not intended for direct consumer use. Used internally by encryption services.

### Overview

`AppService` provides the application ID (`APP_ID`) injection token value. It is used by the `EncryptionService` to generate unique encryption keys per application instance.

### Setup & Initialization

The `APP_ID` must be provided in your app module:

```typescript
import { APP_ID } from '@angular/core';

@NgModule({
  providers: [
    {
      provide: APP_ID,
      useValue: '056991ac-3537-43ab-b5b9-83edf6554eff',
    },
  ]
})
export class AppModule { }
```

> **Note:** The `APP_ID` is required for encryption features. Without it, encryption services will not function correctly.

### Methods

| Name | Parameters | Returns | Description |
|------|-----------|---------|-------------|
| (property) `appID` | — | `string` | The injected `APP_ID` value |

### Usage

```typescript
import { AppService } from 'http-request-manager';

@Injectable({ providedIn: 'root' })
export class EncryptionService {
  private app = inject(AppService);

  generateKey(): string {
    // Uses this.app.appID as part of key generation
    return this.app.appID;
  }
}
```

---

## HeadersService

### Overview

`HeadersService` manages HTTP headers for API requests. It provides a simple interface for generating `HttpHeaders` objects that combine default headers with request-specific overrides.

**Features:**
- 📝 Default header management
- 🔄 Merge default and request-specific headers
- 📦 Returns Angular `HttpHeaders` ready for `HttpClient`

### Methods

| Name | Parameters | Returns | Description |
|------|-----------|---------|-------------|
| `generateHeaders` | `headers?: Record<string, string>` | `{ headers: HttpHeaders }` | Merges default headers with provided headers and returns an `HttpHeaders` object |

### Usage

```typescript
import { HeadersService } from 'http-request-manager';

@Component({ ... })
export class MyComponent {
  private headersService = inject(HeadersService);

  basicRequest() {
    // Generate headers with no overrides (uses defaults)
    const defaultHeaders = this.headersService.generateHeaders();
    // Returns: { headers: HttpHeaders }
  }

  customRequest() {
    // Generate headers with custom overrides
    const customHeaders = this.headersService.generateHeaders({
      'Authorization': 'Bearer abc123',
      'X-Custom-Header': 'custom-value'
    });
    // Merges default headers with custom overrides
  }
}
```

### How It Works

The service maintains a `headers` property as the default header set. When `generateHeaders()` is called:

1. If custom headers are provided, they are merged with defaults (custom values override defaults)
2. The merged object is wrapped in an Angular `HttpHeaders` instance
3. The result is returned in the format `{ headers: HttpHeaders }`, ready for `HttpClient` methods

---

## PathQueryService

### Overview

`PathQueryService` constructs URL paths and query strings from structured parameters. It separates path segments from query objects, cleans URL formatting, and builds properly encoded query strings.

**Features:**
- 🔗 Path segment joining with normalization
- ❓ Query parameter building with `URLSearchParams`
- 🧹 URL cleaning (removes double slashes, trailing slashes)
- 📦 Automatic separation of path vs. query parameters

### Methods

| Name | Parameters | Returns | Description |
|------|-----------|---------|-------------|
| `buildAPIPath` | `server: string \| string[], params?: any[] \| any` | `string` | Builds a complete API path from server segments and mixed parameters |

### Usage

```typescript
import { PathQueryService } from 'http-request-manager';

@Component({ ... })
export class MyComponent {
  private pathQuery = inject(PathQueryService);

  buildSimplePath() {
    // Simple path with string server
    const url = this.pathQuery.buildAPIPath('api/users', [123]);
    // Returns: 'api/users/123'
  }

  buildPathWithQuery() {
    // Path with query parameters
    const url = this.pathQuery.buildAPIPath('api/users', [
      123,
      { include: 'profile', fields: ['name', 'email'] }
    ]);
    // Returns: 'api/users/123?include=profile&fields=name,email'
  }

  buildPathWithArrayServer() {
    // Server as array of segments
    const url = this.pathQuery.buildAPIPath(
      ['https://api.example.com', 'v2', 'users'],
      [{ page: 1, limit: 10 }]
    );
    // Returns: 'https://api.example.com/v2/users?page=1&limit=10'
  }

  buildPathWithNoQuery() {
    // Path with only primitive params (no query)
    const url = this.pathQuery.buildAPIPath('api/products', ['category', 'electronics']);
    // Returns: 'api/products/category/electronics'
  }
}
```

### How It Works

1. **Server normalization**: If `server` is an array, segments are joined with `/`
2. **Parameter separation**: Primitive values become path segments; objects become query parameters
3. **Query building**: Query objects are merged, empty values are filtered out, and arrays are comma-joined
4. **URL cleaning**: Double slashes are removed and trailing slashes are stripped

---

## ObjectMergerService

### Overview

`ObjectMergerService` merges request options with module-level configuration defaults. It handles two distinct merge strategies: one for HTTP request options (`ApiRequest`) and one for local storage options (`SettingOptions`).

**Features:**
- 🔀 Merge HTTP request options with global defaults
- 📦 Merge local storage options with global defaults
- 🎯 Smart merge logic (per-property override rules)
- 🛡️ Fallback to config defaults when values are missing

### Methods

| Name | Parameters | Returns | Description |
|------|-----------|---------|-------------|
| `mergeOptions` | `options?: ApiRequest` | `ApiRequest` | Merges HTTP request options with `forRoot` config defaults |
| `mergeStorageOptions` | `options?: SettingOptions` | `SettingOptions` | Merges local storage options with `forRoot` config defaults |

### Usage

```typescript
import { ObjectMergerService } from 'http-request-manager';

@Component({ ... })
export class MyComponent {
  private merger = inject(ObjectMergerService);

  mergeHttpOptions() {
    // Merge partial request options with global defaults
    const merged = this.merger.mergeOptions({
      server: 'https://api.example.com',
      path: ['users', 123],
      headers: { 'Authorization': 'Bearer token' },
      retry: { times: 5, delay: 2 }
    });
    // Properties not provided fall back to forRoot() config
  }

  mergeStorageOptions() {
    // Merge partial storage options with global defaults
    const merged = this.merger.mergeStorageOptions({
      storage: 1,
      expiresIn: '7d'
    });
    // expiresIn is converted to epoch via UtilsService.expires()
    // Other properties fall back to forRoot() LocalStorageOptions
  }
}
```

### Merge Rules

#### HTTP Options (`mergeOptions`)

| Property | Merge Behavior |
|----------|----------------|
| `server` | Uses option value if not empty string; otherwise falls back to config |
| `path` | Concatenated: `[...option.path, ...config.path]` |
| `headers` | Merged: `{...option.headers, ...config.headers}` (option overrides config) |
| `retry` | Uses option if `times !== 0` or `delay !== 3`; otherwise uses config |
| `polling` | Uses option if `!== 0`; otherwise uses config |
| `displayError` | Uses option if truthy; otherwise uses config |
| `stream` | Uses option if truthy; otherwise uses config |

#### Storage Options (`mergeStorageOptions`)

| Property | Merge Behavior |
|----------|----------------|
| `storage` | Uses option if defined; otherwise uses config |
| `expires` | Uses option if numeric and > 0; computes from `expiresIn` if present; otherwise uses config |
| `expiresIn` | Uses option if defined; otherwise uses config |
| `encrypted` | Uses option if defined; otherwise uses config |

---

## QueryParamsTrackerService

⚠️ **Internal Service** — Currently commented out / not active. Intended for future use in tracking query parameter changes across requests.

### Overview

`QueryParamsTrackerService` tracks query parameter changes to detect duplicate or new parameter values. It uses local storage for persistence and supports both exact matching and variation-based detection modes.

**Features:**
- 🔍 Detect new vs. previously-seen query parameter values
- 📊 Track per-path parameter state
- ⏱️ Expiry-based tracking with configurable watch windows
- 💾 Local storage persistence for state survival across sessions
- 🎯 Two detection modes: `exact` and `variation`

### Status

> ⚠️ This service is currently **commented out** in the source code and is not available for use. It is documented here for reference when it becomes active.

### Planned Methods

| Name | Parameters | Returns | Description |
|------|-----------|---------|-------------|
| `getPathsSnapshot` | — | `QueryTrackerStateInterface['paths']` | Returns a snapshot of all tracked path states |
| `clearTracking` | `resetSessionInit?: boolean` | `void` | Clears all tracking state and local storage |
| `clearTrackingForPath` | `pathKey: string` | `void` | Clears tracking for a specific path |
| `checkRequestOptions` | `requestOptions?: any[], options?: QueryParamsTrackerOptions` | `boolean` | Checks if request options represent a new or changed query |
| `matchesPath` | `requestOptions?: any[], expectedPathOptions?: any[]` | `boolean` | Checks if two request option sets resolve to the same path |

### Planned Usage

```typescript
// Future usage when service is active
import { QueryParamsTrackerService } from 'http-request-manager';

@Component({ ... })
export class MyComponent {
  private tracker = inject(QueryParamsTrackerService);

  checkForNewParams() {
    // Check if this combination of params is new
    const isNew = this.tracker.checkRequestOptions(
      ['api/users', { page: 1, sort: 'name' }],
      { mode: 'exact' }
    );
    // Returns true the first time, false on subsequent calls with same params
  }

  trackVariations() {
    // Track specific parameter changes
    const hasChanged = this.tracker.checkRequestOptions(
      ['api/products', { category: 'electronics' }],
      { mode: 'variation', watchParams: ['category'] }
    );
    // Returns true when 'category' value changes
  }
}
```

---

## RandomColorUtils

### Overview

`RandomColorUtils` provides standalone utility functions for generating random colors. These are not Angular services — they are exported functions that can be imported directly.

**Features:**
- 🎨 Random hex color generation
- 👁️ Visibility-constrained color generation
- 🖌️ Palette-based color selection
- 🌈 HSL color generation with constraints

### Functions

| Name | Parameters | Returns | Description |
|------|-----------|---------|-------------|
| `RandomHexColor` | — | `string` | Generates a random hex color (e.g., `#FF5733`) |
| `RandomVisibleColor` | `options?: { minBrightness?, maxBrightness? }` | `string` | Generates a hex color within brightness constraints |
| `RandomPaletteColor` | — | `string` | Returns a random color from a predefined visually distinct palette |
| `RandomHSLColor` | `options?: { saturation?, lightness? }` | `string` | Generates a random HSL color string with optional constraints |

### Usage

```typescript
import { RandomHexColor, RandomVisibleColor, RandomPaletteColor, RandomHSLColor } from 'http-request-manager';

// Random hex color
const hex = RandomHexColor();
// Example: '#a3f129'

// Visible color with brightness constraints
const visible = RandomVisibleColor({ minBrightness: 80, maxBrightness: 180 });
// Example: '#7ab34d' — guaranteed to be visible on light/dark backgrounds

// Palette color — always visually distinct
const palette = RandomPaletteColor();
// Example: '#FF6B6B' (Coral) — chosen from 12 predefined colors

// HSL color with saturation and lightness ranges
const hsl = RandomHSLColor({
  saturation: [60, 100],
  lightness: [45, 75]
});
// Example: 'hsl(210, 85%, 60%)'
```

### Color Palette

The `RandomPaletteColor` function selects from these 12 predefined colors:

| Color | Hex |
|-------|-----|
| Coral | `#FF6B6B` |
| Turquoise | `#4ECDC4` |
| Sky Blue | `#45B7D1` |
| Amber | `#FFBE0B` |
| Orange | `#FB5607` |
| Violet | `#8338EC` |
| Azure | `#3A86FF` |
| Green | `#38B000` |
| Purple | `#9D4EDD` |
| Pink | `#FF006E` |
| Blue | `#0077B6` |
| Teal | `#2A9D8F` |

---

## RequestService

⚠️ **Internal Service** — Base class for `HTTPManagerService`. Not intended for direct consumer use.

### Overview

`RequestService` extends `WebsocketService` and provides the foundational HTTP request methods using Angular's `HttpClient`. It manages request state via `BehaviorSubject` observables and supports standard CRUD operations, file downloads, file uploads, and streaming responses.

**Features:**
- 📡 GET, POST, PUT, DELETE HTTP methods
- 📥 File download with progress tracking
- 📤 File upload with validation and progress
- 🌊 Streaming response support (NDJSON)
- 📊 Progress tracking via `BehaviorSubject`
- 🔄 Retry and adapter support via RxJS operators

### State Properties

| Name | Type | Description |
|------|------|-------------|
| `isPending` | `BehaviorSubject<boolean>` | Whether a request is in progress |
| `isPending$` | `Observable<boolean>` | Observable of pending state |
| `progress` | `BehaviorSubject<number>` | Current progress percentage (0–100) |
| `progress$` | `Observable<number>` | Observable of progress |
| `streamProgress` | `BehaviorSubject<StreamProgressModel>` | Streaming progress details |
| `streamProgress$` | `Observable<StreamProgressModel>` | Observable of stream progress |

### Methods

| Name | Parameters | Returns | Description |
|------|-----------|---------|-------------|
| `getRecordRequest` | `options: ApiRequest` | `Observable<T>` | HTTP GET request; supports streaming overload |
| `createRecordRequest` | `options: ApiRequest, data: any` | `Observable<T>` | HTTP POST request; supports streaming overload |
| `updateRecordRequest` | `options: ApiRequest, data: any` | `Observable<T>` | HTTP PUT request |
| `deleteRecordRequest` | `options: ApiRequest` | `Observable<T>` | HTTP DELETE request |
| `downloadFileRequest` | `options: ApiRequest` | `Observable<any>` | File download with progress tracking |
| `uploadFileRequest` | `options: ApiRequest` | `Observable<any>` | File upload with validation and progress |

### Usage

> ⚠️ This service is internal. Use `HTTPManagerService` instead, which extends `RequestService` and adds state management, polling, and retry logic.

```typescript
// Internal usage pattern (do not use directly)
// HTTPManagerService extends RequestService and exposes these methods
import { HTTPManagerService } from 'http-request-manager';

@Component({ ... })
export class MyComponent {
  private http = inject(HTTPManagerService);

  getData() {
    this.http.getRecordRequest({
      server: 'api/users',
      path: [123]
    }).subscribe(data => {
      console.log(data);
    });
  }
}
```

### Streaming Overloads

Both `getRecordRequest` and `createRecordRequest` support streaming via overloads:

```typescript
// Non-streaming (default)
getRecordRequest<T>(options: ApiRequest): Observable<T>

// Streaming
getRecordRequest<T>(options: ApiRequest & { stream: true }): Observable<T[]>
```

### File Upload Validation

The `uploadFileRequest` method validates files before uploading:

| Validation | Description |
|-----------|-------------|
| `allowedTypes` | Array of MIME types (supports wildcards like `image/*`) |
| `maxFileSize` | Maximum individual file size in bytes |
| `maxTotalSize` | Maximum total upload size in bytes |

Invalid files are reported via `UploadValidationErrorModel` containing an `invalidFiles` array with file name, size, type, and error reasons.

---

## RequestSignalsService

⚠️ **Internal Service** — Base class for `HTTPManagerSignalsService`. Not intended for direct consumer use.

### Overview

`RequestSignalsService` extends `WebsocketService` and provides the same HTTP request functionality as `RequestService`, but uses Angular **signals** instead of `BehaviorSubject` for state management. This is designed for Angular 19+ applications that prefer signal-based reactivity.

**Features:**
- 📡 GET, POST, PUT, DELETE HTTP methods (signal-based state)
- 📥 File download with progress tracking
- 📤 File upload with validation and progress
- 🌊 Streaming response support (NDJSON)
- 📊 Progress tracking via Angular signals
- 🔄 Computed `isIdle` signal for convenience

### State Properties

| Name | Type | Description |
|------|------|-------------|
| `isPending` | `WritableSignal<boolean>` | Whether a request is in progress |
| `progress` | `WritableSignal<number>` | Current progress percentage (0–100) |
| `isIdle` | `ComputedSignal<boolean>` | Computed as `!isPending()` — convenience for template binding |

### Methods

| Name | Parameters | Returns | Description |
|------|-----------|---------|-------------|
| `getRecordRequest` | `options: ApiRequest` | `Observable<T>` | HTTP GET request; supports streaming overload |
| `createRecordRequest` | `options: ApiRequest, data: any` | `Observable<T>` | HTTP POST request; supports streaming overload |
| `updateRecordRequest` | `options: ApiRequest, data: any` | `Observable<T>` | HTTP PUT request |
| `deleteRecordRequest` | `options: ApiRequest` | `Observable<T>` | HTTP DELETE request |
| `downloadFileRequest` | `options: ApiRequest` | `Observable<any>` | File download with progress tracking |
| `uploadFileRequest` | `options: ApiRequest` | `Observable<any>` | File upload with validation and progress |

### Usage

> ⚠️ This service is internal. Use `HTTPManagerSignalsService` instead, which extends `RequestSignalsService` and adds signal-based state management, polling, and retry logic.

```typescript
// Internal usage pattern (do not use directly)
// HTTPManagerSignalsService extends RequestSignalsService
import { HTTPManagerSignalsService } from 'http-request-manager';

@Component({ ... })
export class MyComponent {
  private http = inject(HTTPManagerSignalsService);

  // Signal-based state access
  isLoading = this.http.isPending;   // WritableSignal<boolean>
  progress = this.http.progress;      // WritableSignal<number>
  isIdle = this.http.isIdle;          // ComputedSignal<boolean>

  getData() {
    this.http.getRecordRequest({
      server: 'api/users',
      path: [123]
    }).subscribe(data => {
      console.log(data);
    });
  }
}
```

### Key Differences from RequestService

| Feature | RequestService | RequestSignalsService |
|---------|---------------|----------------------|
| State type | `BehaviorSubject` | `WritableSignal` |
| Pending state | `isPending$` (Observable) | `isPending()` (Signal) |
| Progress state | `progress$` (Observable) | `progress()` (Signal) |
| Idle state | Not available | `isIdle` (ComputedSignal) |
| Angular version | 14+ | 19+ |
| Finalize | `isPending.next(false)` | `isPending.set(false)` |
| Streaming operator | `requestStreaming` | `requestStreamingOperator` |

---

## Related Documentation

- [`HTTP Manager`](HTTP_MANAGER_README.md) — Observable-based HTTP client (uses `RequestService`)
- [`HTTP Signals Manager`](HTTP_SIGNALS_MANAGER_README.md) — Signal-based HTTP client (uses `RequestSignalsService`)
- [`Utils Service`](UTILS_README.md) — General utilities (encryption, JSON, type checking)
- [`Encryption`](ENCRYPTION_README.md) — Encryption service details
- [`Models`](MODELS_README.md) — Configuration models reference
- [`Upload Request`](UPLOAD_REQUEST_README.md) — File upload documentation
